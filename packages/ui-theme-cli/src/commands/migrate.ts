import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { basename, dirname, extname, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { CliIO } from './index.ts';
import { cliVersion } from './version.ts';
import { readConfig, writeFileAtomic } from '../config.ts';
import { displayPath, isInside, samePath } from '../paths.ts';
import {
  frameworkCandidates,
  registryFramework,
  runtimePackage,
} from '../bases.ts';
import {
  nativePackage,
  packageRange,
  rewriteNativeManifest,
  rewritePackageImports,
  rewritePackageManifest,
} from '../migrate/packages.ts';
import {
  rewriteManifest,
  rewriteSource,
  type LocalControls,
} from '../migrate/rewrite.ts';
import { declaresLegacyWeb } from '../migrate/runtime.ts';

const ignored = new Set([
  'node_modules',
  '.git',
  '.next',
  '.nuxt',
  '.output',
  '.svelte-kit',
  '.turbo',
  '.vercel',
  '.cache',
  '.expo',
  'build',
  'coverage',
  'dist',
  'out',
]);

const nativeProjects = new Set(['ios', 'android']);

const extensions = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.mts',
  '.cts',
  '.css',
  '.vue',
]);

interface Change {
  file: string;
  before: string;
  after: string;
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex');

async function sourceFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await readdir(directory, { withFileTypes: true });
  // src/ios can hold app source, so skip only the folders beside a package.json
  const isAppRoot = entries.some((entry) => entry.name === 'package.json');

  for (const entry of entries) {
    const file = resolve(directory, entry.name);

    if (
      entry.isDirectory() &&
      !ignored.has(entry.name) &&
      !(isAppRoot && nativeProjects.has(entry.name))
    )
      files.push(...(await sourceFiles(file)));
    else if (entry.isFile() && extensions.has(extname(file))) files.push(file);
  }

  return files;
}

async function localControls(root: string): Promise<LocalControls> {
  const saved = await readConfig(root);
  const controls: LocalControls = {};

  for (const [old, component, exported] of [
    ['UIThemeSwitcher', 'theme-selector', 'ThemeSelector'],
    ['UIThemeSelector', 'color-theme-selector', 'ColorThemeSelector'],
  ]) {
    const record = saved?.installed?.[component];

    if (!record?.files.length) continue;
    let valid = true;
    let control: string | undefined;

    for (const entry of record.files) {
      const file = resolve(root, entry.path);

      if (samePath(root, file) || !isInside(root, file)) {
        valid = false;
        break;
      }

      try {
        for (let part = file; !samePath(part, root); part = dirname(part))
          if ((await lstat(part)).isSymbolicLink())
            throw new Error('Symlink control');

        if (hash(await readFile(file, 'utf8')) !== entry.hash) {
          valid = false;
          break;
        }

        if (
          basename(file) === `${component}.tsx` ||
          basename(file) === `${component}.jsx`
        )
          control = file;
      } catch {
        valid = false;
        break;
      }
    }

    if (valid && control)
      controls[old] = { file: control, exportName: exported };
  }

  return controls;
}

async function applyChanges(changes: Change[]) {
  for (const change of changes) {
    if (
      (await lstat(change.file)).isSymbolicLink() ||
      (await readFile(change.file, 'utf8')) !== change.before
    )
      throw new Error(
        `File changed during migration planning: ${change.file}. Run the preview again.`
      );
  }

  const touched: Change[] = [];

  try {
    for (const change of changes) {
      touched.push(change);
      await writeFileAtomic(change.file, change.after);
    }
  } catch (error) {
    for (const change of touched.reverse())
      await writeFileAtomic(change.file, change.before);
    throw error;
  }
}

export async function runMigration(
  args: string[],
  io: CliIO = {}
): Promise<number> {
  const stdout = io.stdout ?? console.log;
  const stderr = io.stderr ?? console.error;

  if (args[0] === 'packages') return runPackagesMigration(args.slice(1), io);

  try {
    const { values } = parseArgs({
      args,
      options: {
        cwd: { type: 'string', short: 'c' },
        yes: { type: 'boolean', short: 'y' },
        'dry-run': { type: 'boolean' },
        preview: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        json: { type: 'boolean' },
      },
    });

    if (values.help) {
      stdout(
        'uitheme migrate [--cwd <app>] [--dry-run|--preview] [--yes]\nPreview or apply the package and import migration from UI-Theme 1 to the @ui-theme packages. Custom styled controls require manual migration.\n\nuitheme migrate packages [path] [--dry-run|--preview] [--yes]\nMove an app from uitheme-web or uitheme-rn to the @ui-theme packages.'
      );

      return 0;
    }

    const root = resolve(values.cwd ?? process.cwd());
    const known = await localControls(root);
    const changes: Change[] = [];
    const diagnostics: string[] = [];
    const manifestFile = resolve(root, 'package.json');
    const manifest = await readFile(manifestFile, 'utf8');
    const options = { legacyWeb: declaresLegacyWeb(JSON.parse(manifest)) };
    const nextManifest = rewriteManifest(manifest, options);
    const frameworks = new Set<string>();
    const remaining: string[] = [];

    for (const file of await sourceFiles(root)) {
      const before = await readFile(file, 'utf8');
      const controls: LocalControls = {};

      for (const [name, control] of Object.entries(known))
        if (control) {
          let local = relative(dirname(file), control.file)
            .replaceAll('\\', '/')
            .replace(/\.[jt]sx$/, '');

          if (!local.startsWith('.')) local = './' + local;
          controls[name] = { ...control, file: local };
        }

      const result = rewriteSource(before, file, controls, options);
      diagnostics.push(
        ...result.diagnostics.map(
          (message) => `${displayPath(root, file)}: ${message}`
        )
      );

      // ui-theme 1 apps move on to the @ui-theme packages in the same run
      const moved = rewritePackageImports(result.text, file);

      if (moved.remaining) remaining.push(displayPath(root, file));
      moved.frameworks.forEach((name) => frameworks.add(name));

      if (moved.text !== before)
        changes.push({ file, before, after: moved.text });
    }

    const declared = {
      ...JSON.parse(nextManifest).devDependencies,
      ...JSON.parse(nextManifest).dependencies,
    };

    // an app without framework imports keeps the framework that it declares
    if (!frameworks.size)
      for (const framework of frameworkCandidates(declared))
        frameworks.add(runtimePackage(registryFramework(framework)));

    const movedManifest =
      'uitheme-web' in declared
        ? rewritePackageManifest(
            nextManifest,
            [...frameworks],
            !remaining.length
          )
        : nextManifest;

    if (movedManifest !== manifest)
      changes.unshift({
        file: manifestFile,
        before: manifest,
        after: movedManifest,
      });

    const range = packageRange(declared['uitheme-web']);

    const original = {
      ...JSON.parse(manifest).devDependencies,
      ...JSON.parse(manifest).dependencies,
    };

    const added = Object.keys({
      ...JSON.parse(movedManifest).dependencies,
      ...JSON.parse(movedManifest).devDependencies,
    })
      .filter((name) => name.startsWith('@ui-theme/') && !(name in original))
      .map((name) => `${name}@${range}`);

    if (remaining.length)
      diagnostics.push(
        ...remaining.map(
          (path) =>
            `${path}: still imports uitheme-web. Change this import to the @ui-theme packages.`
        )
      );

    const status = diagnostics.length
      ? 'manual-required'
      : values['dry-run'] || values.preview || !values.yes
        ? 'preview'
        : 'ready';

    const report = {
      status,
      files: changes.map((change) => ({
        path: displayPath(root, change.file),
        before: change.before,
        after: change.after,
      })),
      dependencies: added,
      diagnostics,
    };

    stdout(
      values.json
        ? JSON.stringify(report, null, 2)
        : [
            `Migration status: ${status}.`,
            ...changes.map(
              (change) =>
                `--- ${displayPath(root, change.file)}\n${change.before}\n+++ ${displayPath(root, change.file)}\n${change.after}`
            ),
            ...(added.length
              ? [
                  `Dependencies: ${added.join(' ')}. Run your package manager after migration to install them.`,
                ]
              : []),
          ].join('\n')
    );

    if (diagnostics.length) {
      stderr(
        `Migration status: manual-required. No files changed.\n${diagnostics.join('\n')}\nInstall @ui-theme/core and the @ui-theme package for your framework on a migration branch before running uitheme add theme-selector color-theme-selector. Then review custom props and provider setup, and run migrate again. Complete the source migration before building or deploying the app.`
      );

      return 2;
    }

    if (values['dry-run'] || values.preview || !values.yes) {
      if (!values.json)
        stdout('Preview only. Run migrate with --yes to apply this plan.');

      return 0;
    }

    await applyChanges(changes);

    stdout(
      `Migration complete. Rewrote ${changes.length} file(s). Install dependencies and verify the application.`
    );

    return 0;
  } catch (error) {
    stderr(error instanceof Error ? error.message : String(error));

    return 1;
  }
}

async function runPackagesMigration(
  args: string[],
  io: CliIO
): Promise<number> {
  const stdout = io.stdout ?? console.log;
  const stderr = io.stderr ?? console.error;

  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        cwd: { type: 'string', short: 'c' },
        yes: { type: 'boolean', short: 'y' },
        'dry-run': { type: 'boolean' },
        preview: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        json: { type: 'boolean' },
      },
    });

    if (values.help) {
      stdout(
        'uitheme migrate packages [path] [--dry-run|--preview] [--yes]\nMove an app from uitheme-web or uitheme-rn to the @ui-theme packages. Changes the imports and package.json. Preview by default.'
      );

      return 0;
    }

    const root = resolve(positionals[0] ?? values.cwd ?? process.cwd());
    const manifestFile = resolve(root, 'package.json');
    const manifest = await readFile(manifestFile, 'utf8');
    const parsed = JSON.parse(manifest);
    const declared = { ...parsed.devDependencies, ...parsed.dependencies };
    const sources: Change[] = [];
    const remainingWeb: string[] = [];
    const remainingNative: string[] = [];
    let movedNative = false;
    const frameworks = new Set<string>();

    for (const file of await sourceFiles(root)) {
      const before = await readFile(file, 'utf8');
      const result = rewritePackageImports(before, file, true);

      if (result.text !== before)
        sources.push({ file, before, after: result.text });

      if (result.remaining) remainingWeb.push(displayPath(root, file));

      if (result.remainingNative) remainingNative.push(displayPath(root, file));
      movedNative ||= result.movedNative;
      result.frameworks.forEach((name) => frameworks.add(name));
    }

    // an app without framework imports keeps the framework that it declares
    if (!frameworks.size)
      for (const framework of frameworkCandidates(declared))
        frameworks.add(runtimePackage(registryFramework(framework)));

    const webManifest =
      'uitheme-web' in declared
        ? rewritePackageManifest(
            manifest,
            [...frameworks],
            !remainingWeb.length
          )
        : manifest;

    // the @ui-theme packages release together, so the CLI version is also theirs
    const nativeRange = `^${await cliVersion()}`;

    const nextManifest = rewriteNativeManifest(
      webManifest,
      !remainingNative.length,
      nativeRange
    );

    const remaining = [...new Set([...remainingWeb, ...remainingNative])];

    const changes = [
      ...(nextManifest === manifest
        ? []
        : [{ file: manifestFile, before: manifest, after: nextManifest }]),
      ...sources,
    ];

    const preview = values['dry-run'] || values.preview || !values.yes;
    const range = packageRange(declared['uitheme-web']);

    const next = JSON.parse(nextManifest);

    const added = Object.keys({
      ...next.dependencies,
      ...next.devDependencies,
    }).filter(
      (name) =>
        name !== nativePackage &&
        name.startsWith('@ui-theme/') &&
        !(name in declared)
    );

    const hadNative = [
      parsed.dependencies,
      parsed.devDependencies,
      parsed.peerDependencies,
      parsed.optionalDependencies,
    ].some((block) => block?.[nativePackage] !== undefined);

    const hasNative = [
      next.dependencies,
      next.devDependencies,
      next.peerDependencies,
      next.optionalDependencies,
    ].some((block) => block?.[nativePackage] !== undefined);

    const report = {
      status: remaining.length
        ? 'manual-required'
        : !changes.length
          ? 'nothing-to-do'
          : preview
            ? 'preview'
            : 'ready',
      files: changes.map((change) => ({
        path: displayPath(root, change.file),
        before: change.before,
        after: change.after,
      })),
      dependencies: [
        ...added.map((name) => `${name}@${range}`),
        ...(!hadNative && hasNative ? [`${nativePackage}@${nativeRange}`] : []),
      ],
      remaining,
    };

    if (values.json) stdout(JSON.stringify(report, null, 2));
    else if (!changes.length && !remaining.length)
      stdout(
        'Nothing to migrate. The app does not use uitheme-web or uitheme-rn.'
      );
    else
      stdout(
        [
          `Migration status: ${report.status}.`,
          ...changes.map(
            (change) =>
              `--- ${displayPath(root, change.file)}\n${change.before}\n+++ ${displayPath(root, change.file)}\n${change.after}`
          ),
          ...(report.dependencies.length
            ? [
                `Dependencies: ${report.dependencies.join(' ')}. Run your package manager after migration to install them.`,
              ]
            : []),
        ].join('\n')
      );

    for (const [name, paths] of [
      ['uitheme-web', remainingWeb],
      ['uitheme-rn', remainingNative],
    ] as const)
      if (paths.length)
        stderr(
          `These files still import ${name}, so package.json keeps it:\n${paths.map((path) => `  ${path}`).join('\n')}\nChange these imports to the @ui-theme packages, then run \`uitheme migrate packages\` again.`
        );

    if (movedNative && !hasNative)
      stderr(
        `package.json does not declare uitheme-rn, so the migration does not add ${nativePackage} to it. Add ${nativePackage}@${nativeRange} to the package.json that declares your React Native dependencies.`
      );

    if (!changes.length) return remaining.length ? 2 : 0;

    if (preview) {
      if (!values.json)
        stdout(
          'Preview only. Run migrate packages with --yes to apply this plan.'
        );

      return remaining.length ? 2 : 0;
    }

    await applyChanges(changes);

    if (!values.json)
      stdout(
        `Migration complete. Rewrote ${changes.length} file(s). Install dependencies and verify the application.`
      );

    return remaining.length ? 2 : 0;
  } catch (error) {
    stderr(error instanceof Error ? error.message : String(error));

    return 1;
  }
}
