import { basename, dirname, join, relative } from 'node:path';
import { applyEdits, type Edit } from '../migrate/rewrite.ts';
import { displayPath, isInside } from '../paths.ts';
import { planSharedUtils } from './shared-utils.ts';
import { baseCssLayer, registryFramework, runtimePackages } from '../bases.ts';
import { detectThemeSetup, sourcePaths } from '../theme/detect.ts';
import {
  choicesFor,
  convert,
  labelFor,
  manualStep,
  type Conversion,
} from '../theme/plan.ts';
import {
  legacyModules,
  reactProviders,
  targetFor,
  type ReactTarget,
} from '../theme/targets.ts';
import {
  ConversionRefusal,
  messages,
  type ExistingChoice,
} from './messages.ts';
import { readConfig } from '../config.ts';
import {
  hasTrailingComma,
  isCall,
  memberName,
  memberObject,
  moduleName,
  parseModule,
  text,
  walk,
  type t,
} from '../parse.ts';
import type { ProjectProfile } from '../types.ts';
import {
  appendObjectProperty,
  objectProperty,
  transformTailwind3,
  transformTailwind4,
  declareLayer,
  transformVariables,
  unwrapExpression,
} from '../tailwind/index.ts';
import {
  missingDependencies,
  planFile,
  readOptional,
  runtimeDependencies,
  serializeConfig,
  settleConflict,
} from './index.ts';
import type { InstallPlan, PlannedFile, PlanOptions } from './index.ts';

async function firstFile(
  candidates: string[]
): Promise<{ path: string; content: string } | undefined> {
  for (const path of candidates) {
    const content = await readOptional(path);

    if (content !== undefined) return { path, content };
  }
}

function sourceFile(cwd: string, path: string, content: string): t.Program {
  try {
    return parseModule(path, content);
  } catch {
    throw new Error(
      `${displayPath(cwd, path)} has a syntax error, so the CLI cannot add the provider. Fix the error and run init again, or add the provider yourself.`
    );
  }
}

const wrapperName = 'ThemeProvider',
  scriptName = 'ThemeScript';

function reactTarget(profile: ProjectProfile): ReactTarget {
  const target = targetFor(profile.framework);

  if (target.kind !== 'react')
    throw new Error(`${profile.framework} has no React provider`);

  return target;
}

// Wrap the children of a JSX element and indent them one more level.
// `\n    <App />\n  ` becomes `\n    <Name>\n      <App />\n    </Name>\n  `.
function wrapChildren(inner: string, name: string): string {
  const last = inner.lastIndexOf('\n');

  if (last === -1) return `<${name}>${inner}</${name}>`;

  const body = inner.slice(0, last),
    closingIndent = inner.slice(last + 1),
    childIndent = /\n([ \t]*)\S/.exec(body)?.[1] ?? closingIndent;

  const unit = childIndent.startsWith(closingIndent)
    ? childIndent.slice(closingIndent.length) || '  '
    : '  ';

  return `\n${childIndent}<${name}>${body.replace(/\n(?=[ \t]*\S)/g, `\n${unit}`)}\n${childIndent}</${name}>\n${closingIndent}`;
}

// a jsx element with children, as the typescript api distinguished it
function isJsxElement(
  node: t.Node
): node is t.JSXElement & { closingElement: t.JSXClosingElement } {
  return node.type === 'JSXElement' && node.closingElement !== null;
}

function relativeImport(from: string, to: string): string {
  const path = relative(dirname(from), to)
    .replaceAll('\\', '/')
    .replace(/\.[jt]sx?$/, '');

  return path.startsWith('.') ? path : `./${path}`;
}

function isReactRoot(receiver: t.Expression, file: t.Program): boolean {
  const functions = new Set<string>(),
    namespaces = new Set<string>();

  for (const statement of file.body) {
    if (
      statement.type !== 'ImportDeclaration' ||
      statement.source.value !== 'react-dom/client'
    )
      continue;

    for (const specifier of statement.specifiers) {
      if (specifier.type !== 'ImportSpecifier')
        namespaces.add(specifier.local.name);
      else if (moduleName(specifier.imported) === 'createRoot')
        functions.add(specifier.local.name);
    }
  }

  const createsRoot = (expression: t.Node): boolean => {
    if (!isCall(expression)) return false;

    const called = expression.callee,
      namespace = memberObject(called);

    return (
      (called.type === 'Identifier' && functions.has(called.name)) ||
      (memberName(called) === 'createRoot' &&
        namespace?.type === 'Identifier' &&
        namespaces.has(namespace.name))
    );
  };

  if (createsRoot(receiver)) return true;

  if (receiver.type !== 'Identifier') return false;
  let known = false;
  walk(file, (node) => {
    if (
      node.type === 'VariableDeclarator' &&
      node.id.type === 'Identifier' &&
      node.id.name === receiver.name &&
      node.init &&
      createsRoot(node.init)
    )
      known = true;
  });

  return known;
}

function wrapperSource(profile: ProjectProfile, name: string): string {
  const target = reactTarget(profile),
    { provider, headScript } = target,
    options = `defaultTheme="system" defaultColorTheme="default" colorThemes={['default']}`;

  return `${target.directive ? "'use client';\n\n" : ''}import { ${headScript ? `${headScript}, ` : ''}${provider} } from '${target.module}';\n${profile.language === 'ts' ? "import type { ReactNode } from 'react';\n" : ''}${headScript ? `\nexport function ${scriptName}() {\n  return <${headScript} ${options} />;\n}\n` : ''}\nexport function ${name}({ children }${profile.language === 'ts' ? ': { children: ReactNode }' : ''}) {\n  return <${provider} ${options}${target.systemThemeMode ? ` systemThemeMode="${target.systemThemeMode}"` : ''}>{children}</${provider}>;\n}\n`;
}

async function separateProvider(profile: ProjectProfile): Promise<PlannedFile> {
  const directory = isInside(profile.cwd, profile.componentsDir)
      ? dirname(profile.componentsDir)
      : join(profile.cwd, 'components'),
    extension = profile.language === 'ts' ? 'tsx' : 'jsx',
    source = wrapperSource(profile, 'AppUIThemeProvider');

  for (let number = 1; ; number++) {
    const path = join(
      directory,
      `ui-theme-provider${number === 1 ? '' : `-${number}`}.${extension}`
    );

    const existing = await readOptional(path);

    if (existing === undefined || existing === source)
      return planFile(profile, path, source);
  }
}

function legacyWrappers(profile: ProjectProfile): string[] {
  if (targetFor(profile.framework).kind !== 'react') return [];
  const module = reactTarget(profile).module;

  return [
    wrapperSource(profile, wrapperName).replace(
      `'${module}'`,
      `'${legacyModules.get(module)}'`
    ),
    `import { UIThemeProvider } from 'uitheme-web/react';\n${profile.language === 'ts' ? "import type { ReactNode } from 'react';\n" : ''}\nexport function ${wrapperName}({ children }${profile.language === 'ts' ? ': { children: ReactNode }' : ''}) {\n  return <UIThemeProvider defaultTheme="system" defaultColorTheme="default" colorThemes={['default']}>{children}</UIThemeProvider>;\n}\n`,
  ];
}

async function wrapperMounted(
  target: ReactTarget,
  wrapperPath: string
): Promise<boolean> {
  const wrapper = await readOptional(wrapperPath);

  if (
    !wrapper ||
    !target.accepts.some((name) =>
      new RegExp(
        `\\b${name}\\b[^;]*from\\s*['"](?:uitheme-web/|@ui-theme/react)`
      ).test(wrapper)
    )
  )
    return false;
  const stem = basename(wrapperPath).replace(/\.[jt]sx?$/, '');

  for (const path of await sourcePaths(dirname(dirname(wrapperPath)))) {
    if (path === wrapperPath) continue;
    const content = await readOptional(path);

    if (
      content?.includes(`<${wrapperName}`) &&
      new RegExp(`from\\s*['"][^'"]*${stem}['"]`).test(content)
    )
      return true;
  }

  return false;
}

async function upgradeDirect(
  profile: ProjectProfile,
  target: ReactTarget,
  entry: { path: string; content: string },
  elements: t.JSXOpeningElement[],
  providers: Map<
    string,
    {
      exported: string;
      statement: t.ImportDeclaration;
      specifier: t.ImportSpecifier;
    }
  >,
  htmlEdits: Edit[],
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const location = displayPath(profile.cwd, entry.path),
    edits = [...htmlEdits],
    renamed = new Set<string>();

  for (const element of elements) {
    const local = text(entry.content, element.name),
      provider = providers.get(local)!;

    if (target.accepts.includes(provider.exported)) continue;

    const attributes = element.attributes.map((attribute) =>
      attribute.type === 'JSXAttribute' ? String(attribute.name.name) : '...'
    );

    if (
      attributes.includes('...') ||
      (attributes.includes('attribute') && !target.document) ||
      (attributes.includes('attribute') && target.headScript)
    ) {
      manual.push(
        messages.upgradeRefused(location, provider.exported, target.provider)
      );

      return;
    }

    if (target.systemThemeMode && !attributes.includes('systemThemeMode'))
      edits.push({
        start: element.name.end!,
        end: element.name.end!,
        text: ` systemThemeMode="${target.systemThemeMode}"`,
      });

    if (renamed.has(local)) continue;
    renamed.add(local);

    const { statement, specifier } = provider,
      alias = `${target.provider}${target.provider === local ? '' : ` as ${local}`}`;

    const index = statement.specifiers.indexOf(specifier),
      next = statement.specifiers[index + 1],
      previous = statement.specifiers[index - 1],
      // an app on uitheme-web stays on it; the migration renames its imports
      module = [...legacyModules.values()].includes(statement.source.value)
        ? legacyModules.get(target.module)
        : target.module;

    if (statement.source.value === module)
      edits.push({ start: specifier.start!, end: specifier.end!, text: alias });
    else {
      edits.push(
        statement.specifiers.length === 1
          ? {
              start: statement.start!,
              end: statement.end!,
              text: `import { ${alias} } from '${module}';`,
            }
          : {
              start:
                next || previous?.type !== 'ImportSpecifier'
                  ? specifier.start!
                  : previous.end!,
              end: next ? next.start! : specifier.end!,
              text: '',
            },
        ...(statement.specifiers.length === 1
          ? []
          : [
              {
                start: statement.end!,
                end: statement.end!,
                text: `\nimport { ${alias} } from '${module}';`,
              },
            ])
      );
    }
  }

  if (
    target.headScript &&
    !new RegExp(`\\b${target.headScript}\\b`).test(entry.content) &&
    !/\bserverTheme=/.test(entry.content)
  )
    manual.push(messages.headScript(location, target.headScript));

  if (edits.length)
    files.push(
      await planFile(profile, entry.path, applyEdits(entry.content, edits))
    );
}

async function reactProvider(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[],
  options: PlanOptions
): Promise<void> {
  const extensions =
    profile.language === 'ts' ? ['tsx', 'jsx', 'js'] : ['jsx', 'js', 'tsx'];

  const target = reactTarget(profile),
    stems = target.stems;

  const entry = await firstFile(
    stems.flatMap((stem) =>
      extensions.map((extension) => join(profile.cwd, `${stem}.${extension}`))
    )
  );

  if (!entry) {
    manual.push(
      `Add a ${target.provider} around the application root. No recognized application entry file was found.`
    );

    return;
  }

  const file = sourceFile(profile.cwd, entry.path, entry.content);
  const source = entry.content;

  const edits: { start: number; end: number; text: string }[] = [],
    scriptEdits: typeof edits = [],
    htmlEdits: typeof edits = [];

  let rootNode: t.Node | undefined,
    scriptUsed = false;

  if (target.document) {
    const bodies: (t.JSXElement & { closingElement: t.JSXClosingElement })[] =
      [];

    walk(file, (node) => {
      if (
        isJsxElement(node) &&
        text(source, node.openingElement.name) === 'body'
      )
        bodies.push(node);
    });

    if (bodies.length !== 1) {
      manual.push(
        `Wrap the application content in ${displayPath(profile.cwd, entry.path)} with ${target.provider}. The document body is not a single JSX element.`
      );

      return;
    }

    const body = bodies[0];
    rootNode = body;
    edits.push({
      start: body.openingElement.end!,
      end: body.openingElement.end!,
      text: `<${wrapperName}>`,
    });
    edits.push({
      start: body.closingElement.start!,
      end: body.closingElement.start!,
      text: `</${wrapperName}>`,
    });

    const htmls: t.JSXOpeningElement[] = [];

    walk(file, (node) => {
      if (
        node.type === 'JSXOpeningElement' &&
        text(source, node.name) === 'html'
      )
        htmls.push(node);
    });

    const html = htmls.length === 1 ? htmls[0] : undefined;

    if (
      html &&
      !html.attributes.some(
        (attribute) =>
          attribute.type === 'JSXAttribute' &&
          attribute.name.name === 'suppressHydrationWarning'
      )
    )
      htmlEdits.push({
        start: html.name.end!,
        end: html.name.end!,
        text: ' suppressHydrationWarning',
      });

    if (target.headScript) {
      const heads: t.JSXElement[] = [];

      walk(file, (node) => {
        if (
          isJsxElement(node) &&
          text(source, node.openingElement.name) === 'head'
        )
          heads.push(node);

        if (
          node.type === 'JSXOpeningElement' &&
          text(source, node.name) === scriptName
        )
          scriptUsed = true;
      });

      if (heads.length !== 1) {
        manual.push(
          `Add ${target.headScript} to the document head in ${displayPath(profile.cwd, entry.path)}. The document head is not a single JSX element.`
        );

        return;
      }

      scriptEdits.push({
        start: heads[0].openingElement.end!,
        end: heads[0].openingElement.end!,
        text: `<${scriptName} />`,
      });
    }
  } else {
    const renders: t.Node[] = [];
    walk(file, (node) => {
      if (
        isCall(node) &&
        memberName(node.callee) === 'render' &&
        memberObject(node.callee) !== undefined &&
        isReactRoot(memberObject(node.callee)!, file) &&
        node.arguments.length === 1 &&
        (node.arguments[0].type === 'JSXElement' ||
          node.arguments[0].type === 'JSXFragment')
      )
        renders.push(node.arguments[0]);
    });

    if (renders.length !== 1) {
      manual.push(
        `Wrap the React root in ${displayPath(profile.cwd, entry.path)} with ${target.provider}. The entry uses a custom render function.`
      );

      return;
    }

    const child = renders[0];
    rootNode = child;

    // Keep StrictMode outermost so that it also checks the provider.
    if (
      isJsxElement(child) &&
      ['StrictMode', 'React.StrictMode'].includes(
        text(source, child.openingElement.name)
      )
    ) {
      const start = child.openingElement.end!,
        end = child.closingElement.start!;

      edits.push({
        start,
        end,
        text: wrapChildren(source.slice(start, end), wrapperName),
      });
    } else
      edits.push({
        start: child.start!,
        end: child.end!,
        text: `<${wrapperName}>${text(source, child)}</${wrapperName}>`,
      });
  }

  const wrapperDirectory = isInside(profile.cwd, profile.componentsDir)
    ? dirname(profile.componentsDir)
    : join(profile.cwd, 'components');

  const wrapperPath = join(
    wrapperDirectory,
    `theme-provider.${profile.language === 'ts' ? 'tsx' : 'jsx'}`
  );

  const wrapper = wrapperSource(profile, wrapperName);

  const directProviders = new Map<
    string,
    {
      exported: string;
      statement: t.ImportDeclaration;
      specifier: t.ImportSpecifier;
    }
  >();

  let setupImported: t.ImportDeclaration | undefined;
  let setupConflict = false;

  for (const statement of file.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const module = statement.source.value;

    for (const element of statement.specifiers) {
      if (element.type !== 'ImportSpecifier') continue;
      const exported = moduleName(element.imported);

      if (
        [
          '@ui-theme/react',
          '@ui-theme/react/next',
          legacyModules.get('@ui-theme/react'),
          legacyModules.get('@ui-theme/react/next'),
        ].includes(module) &&
        reactProviders.includes(exported)
      )
        directProviders.set(element.local.name, {
          exported,
          statement,
          specifier: element,
        });

      if (element.local.name === wrapperName) {
        if (
          exported === wrapperName &&
          module === relativeImport(entry.path, wrapperPath)
        )
          setupImported = statement;
        else setupConflict = true;
      }
    }
  }

  const directElements: t.JSXOpeningElement[] = [];
  let setupUsed = false;

  if (rootNode)
    walk(rootNode, (node) => {
      if (node.type === 'JSXOpeningElement') {
        const tag = text(source, node.name);

        if (directProviders.has(tag)) directElements.push(node);

        if (tag === wrapperName) setupUsed = true;
      }
    });

  if (directElements.length) {
    await upgradeDirect(
      profile,
      target,
      entry,
      directElements,
      directProviders,
      htmlEdits,
      files,
      manual
    );

    return;
  }

  if (
    !(setupUsed && setupImported) &&
    (await wrapperMounted(target, wrapperPath))
  ) {
    if (htmlEdits.length)
      files.push(
        await planFile(
          profile,
          entry.path,
          applyEdits(entry.content, htmlEdits)
        )
      );

    return;
  }

  const fresh = await planFile(profile, wrapperPath, wrapper),
    planned =
      fresh.before !== undefined &&
      legacyWrappers(profile).includes(fresh.before)
        ? fresh
        : await settleConflict(profile, fresh, 'existing', options);

  if (setupUsed && setupImported) {
    files.push(planned);
    const upgrade = [...htmlEdits];

    if (scriptEdits.length && !scriptUsed) {
      if (planned.kept)
        manual.push(
          `Kept your ${displayPath(profile.cwd, wrapperPath)}. It does not export ${scriptName}, so the theme can flash before hydration. Run init with --overwrite, or add ${target.headScript} to the document head yourself.`
        );
      else
        upgrade.push(...scriptEdits, {
          start: setupImported.start!,
          end: setupImported.end!,
          text: `import { ${wrapperName}, ${scriptName} } from '${relativeImport(entry.path, wrapperPath)}';`,
        });
    }

    if (upgrade.length)
      files.push(
        await planFile(profile, entry.path, applyEdits(entry.content, upgrade))
      );

    return;
  }

  // The kept file may export something else, so the CLI does not wire it.
  if (planned.kept) {
    files.push(planned);
    manual.push(
      `Kept your ${displayPath(profile.cwd, wrapperPath)}. Wrap the application root in ${displayPath(profile.cwd, entry.path)} with the provider.`
    );

    return;
  }

  if (
    setupConflict ||
    setupUsed ||
    new RegExp(`\\b(?:const|function|class)\\s+${wrapperName}\\b`).test(
      entry.content
    )
  ) {
    manual.push(
      `Choose an unused provider binding in ${displayPath(profile.cwd, entry.path)}. ${wrapperName} already belongs to existing source. Rename that binding, or wrap the root with ${target.provider} yourself.`
    );

    return;
  }

  let content = entry.content;

  content = applyEdits(content, [...edits, ...scriptEdits, ...htmlEdits]);
  const imported = `import { ${wrapperName}${scriptEdits.length ? `, ${scriptName}` : ''} } from '${relativeImport(entry.path, wrapperPath)}';\n`;
  let insertAt = 0;

  for (const directive of file.directives) insertAt = directive.end!;

  content =
    content.slice(0, insertAt) +
    (insertAt ? '\n' : '') +
    imported +
    content.slice(insertAt);
  files.push(planned, await planFile(profile, entry.path, content));
}

async function vueProvider(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const entry = await firstFile(
    ['src/main.ts', 'src/main.js', 'main.ts', 'main.js'].map((path) =>
      join(profile.cwd, path)
    )
  );

  if (!entry) {
    manual.push(
      'Install createUITheme() with app.use() before app.mount() in the Vue entry.'
    );

    return;
  }

  if (
    /\.use\(\s*createUITheme\(/.test(entry.content) &&
    /from\s*['"](?:uitheme-web\/vue|@ui-theme\/vue)['"]/.test(entry.content)
  )
    return;
  const file = sourceFile(profile.cwd, entry.path, entry.content);
  const mounts: (t.CallExpression | t.OptionalCallExpression)[] = [];
  walk(file, (node) => {
    if (isCall(node) && memberName(node.callee) === 'mount') mounts.push(node);
  });

  if (mounts.length !== 1) {
    manual.push(
      `Install createUITheme() with app.use() in ${displayPath(profile.cwd, entry.path)}. The entry has no single mount call.`
    );

    return;
  }

  const mount = mounts[0].callee;

  const receiver = memberObject(mount);

  if (!receiver)
    throw new Error(
      `Install createUITheme() on the Vue application in ${displayPath(profile.cwd, entry.path)}. Its mount call is custom.`
    );

  const createsApp = (node: t.Node) =>
    isCall(node) &&
    node.callee.type === 'Identifier' &&
    node.callee.name === 'createApp';

  let known = false;
  walk(receiver, (node) => {
    if (createsApp(node)) known = true;
  });

  if (receiver.type === 'Identifier')
    walk(file, (node) => {
      if (
        node.type === 'VariableDeclarator' &&
        node.id.type === 'Identifier' &&
        node.id.name === receiver.name &&
        node.init
      )
        walk(node.init, (expression) => {
          if (createsApp(expression)) known = true;
        });
    });

  if (!known) {
    manual.push(
      `Install createUITheme() on the Vue application in ${displayPath(profile.cwd, entry.path)}. Its mount receiver is custom.`
    );

    return;
  }

  const at = receiver.end!;
  const content = `import { createUITheme } from '@ui-theme/vue';\n${entry.content.slice(0, at)}.use(createUITheme({ defaultTheme: 'system', defaultColorTheme: 'default', colorThemes: ['default'] }))${entry.content.slice(at)}`;
  files.push(await planFile(profile, entry.path, content));
}

async function nuxtModule(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const entry = await firstFile(
    ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs'].map((path) =>
      join(profile.cwd, path)
    )
  );

  if (!entry) {
    manual.push(
      "Add '@ui-theme/vue/nuxt' to the modules array in nuxt.config."
    );

    return;
  }

  const file = sourceFile(profile.cwd, entry.path, entry.content);
  let config: t.ObjectExpression | undefined;

  for (const statement of file.body) {
    const exported =
      statement.type === 'TSExportAssignment'
        ? statement.expression
        : statement.type === 'ExportDefaultDeclaration'
          ? statement.declaration
          : undefined;

    if (
      exported &&
      isCall(exported) &&
      exported.callee.type === 'Identifier' &&
      exported.callee.name === 'defineNuxtConfig' &&
      exported.arguments.length === 1
    ) {
      const [argument] = exported.arguments;

      const value =
        argument.type === 'SpreadElement' ||
        argument.type === 'ArgumentPlaceholder'
          ? argument
          : unwrapExpression(argument);

      if (value.type === 'ObjectExpression') config = value;
    }
  }

  if (!config) {
    manual.push(
      "Add '@ui-theme/vue/nuxt' to the existing Nuxt modules. The config is not a plain defineNuxtConfig object."
    );

    return;
  }

  const modules = objectProperty(config, 'modules');
  let content: string;

  if (!modules)
    content = appendObjectProperty(
      entry.content,
      config,
      "modules: ['@ui-theme/vue/nuxt']"
    );
  else {
    const array = unwrapExpression(modules.value);

    if (
      array.type !== 'ArrayExpression' ||
      array.elements.some((value) => value?.type === 'SpreadElement')
    ) {
      manual.push(
        "Add '@ui-theme/vue/nuxt' to the computed Nuxt modules array."
      );

      return;
    }

    if (
      array.elements.some(
        (value) =>
          value?.type === 'StringLiteral' &&
          ['@ui-theme/vue/nuxt', 'uitheme-web/nuxt'].includes(value.value)
      )
    )
      return;
    const end = array.end! - 1;
    content = `${entry.content.slice(0, end)}${array.elements.length && !hasTrailingComma(entry.content, array.elements, end) ? ',' : ''}'@ui-theme/vue/nuxt'${entry.content.slice(end)}`;
  }

  files.push(await planFile(profile, entry.path, content));
}

const svelteOptions = "{ colorThemes: ['default'] }";

async function svelteProvider(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const entry = await firstFile(
    ['src/App.svelte', 'App.svelte'].map((path) => join(profile.cwd, path))
  );

  if (!entry) {
    manual.push(
      'Call provideUITheme() from @ui-theme/svelte in the script of the root Svelte component.'
    );

    return;
  }

  if (
    /provideUITheme\(/.test(entry.content) &&
    /from\s*['"]@ui-theme\/svelte['"]/.test(entry.content)
  )
    return;

  const open =
    /<script\b(?![^>]*\b(?:module|context=["']module["']))[^>]*>/.exec(
      entry.content
    );

  const setup = `provideUITheme({ defaultTheme: 'system', defaultColorTheme: 'default', colorThemes: ['default'] });`;
  const imported = `import { provideUITheme } from '@ui-theme/svelte';`;
  let content: string;

  if (!open)
    content = `<script${profile.language === 'ts' ? ' lang="ts"' : ''}>\n  ${imported}\n\n  ${setup}\n</script>\n\n${entry.content}`;
  else {
    const start = open.index + open[0].length;
    const end = entry.content.indexOf('</script>', start);

    if (end === -1) {
      manual.push(
        `Call provideUITheme() in the script of ${displayPath(profile.cwd, entry.path)}.`
      );

      return;
    }

    content = `${entry.content.slice(0, start)}\n  ${imported}${entry.content.slice(start, end).trimEnd()}\n\n  ${setup}\n${entry.content.slice(end)}`;
  }

  files.push(await planFile(profile, entry.path, content));
}

// wrap the element that render() from @solidjs/web mounts in the provider.
async function solidProvider(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const entry = await firstFile(
    ['src/index.tsx', 'src/index.jsx', 'src/main.tsx', 'src/main.jsx'].map(
      (path) => join(profile.cwd, path)
    )
  );

  if (!entry) {
    manual.push(
      'Wrap the app in <UIThemeProvider> from @ui-theme/solid in the render() call of the Solid entry.'
    );

    return;
  }

  if (
    /<UIThemeProvider\b/.test(entry.content) &&
    /from\s*['"]@ui-theme\/solid['"]/.test(entry.content)
  )
    return;
  const file = sourceFile(profile.cwd, entry.path, entry.content);
  const elements: t.Node[] = [];
  walk(file, (node) => {
    if (
      !isCall(node) ||
      node.callee.type !== 'Identifier' ||
      node.callee.name !== 'render'
    )
      return;

    const [view] = node.arguments;

    if (view?.type !== 'ArrowFunctionExpression') return;

    let body: t.Node = view.body;

    while (body.type === 'ParenthesizedExpression') body = body.expression;

    if (body.type === 'JSXElement' || body.type === 'JSXFragment')
      elements.push(body);
  });

  if (elements.length !== 1) {
    manual.push(
      `Wrap the app in <UIThemeProvider> from @ui-theme/solid in ${displayPath(profile.cwd, entry.path)}. The entry has no single render(() => <App />) call.`
    );

    return;
  }

  const [element] = elements;
  const start = element!.start!;
  const end = element!.end!;
  const content = `import { UIThemeProvider } from '@ui-theme/solid';\n${entry.content.slice(0, start)}<UIThemeProvider defaultTheme="system" defaultColorTheme="default" colorThemes={['default']}>${entry.content.slice(start, end)}</UIThemeProvider>${entry.content.slice(end)}`;
  files.push(await planFile(profile, entry.path, content));
}

// add provideUITheme() to the providers of the application config.
async function angularProvider(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const entry = await firstFile([join(profile.cwd, 'src/app/app.config.ts')]);

  const server = await firstFile([
    join(profile.cwd, 'src/app/app.config.server.ts'),
  ]);

  if (server)
    manual.push(
      'For server rendering, pass the response of angularApp.handle() in src/server.ts through withUITheme() from @ui-theme/angular/ssr. Give provideUITheme() the options from readUITheme(inject(REQUEST)) and cookieStorage. Follow the Angular guide.'
    );

  if (!entry) {
    manual.push(
      'Add provideUITheme() from @ui-theme/angular to the providers of the application config.'
    );

    return;
  }

  if (
    /provideUITheme\(/.test(entry.content) &&
    /from\s*['"]@ui-theme\/angular['"]/.test(entry.content)
  )
    return;
  const file = sourceFile(profile.cwd, entry.path, entry.content);
  const arrays: t.ArrayExpression[] = [];
  walk(file, (node) => {
    if (
      node.type === 'ObjectProperty' &&
      !node.computed &&
      node.key.type === 'Identifier' &&
      node.key.name === 'providers' &&
      node.value.type === 'ArrayExpression'
    )
      arrays.push(node.value);
  });

  if (arrays.length !== 1) {
    manual.push(
      `Add provideUITheme() from @ui-theme/angular to the providers in ${displayPath(profile.cwd, entry.path)}. The file has no single providers array.`
    );

    return;
  }

  const at = arrays[0]!.start! + 1;
  const setup = `provideUITheme({ defaultTheme: 'system', defaultColorTheme: 'default', colorThemes: ['default'] }),`;
  const content = `import { provideUITheme } from '@ui-theme/angular';\n${entry.content.slice(0, at)}\n    ${setup}${entry.content.slice(at)}`;
  files.push(await planFile(profile, entry.path, content));
}

async function svelteKitSetup(
  profile: ProjectProfile,
  files: PlannedFile[],
  manual: string[]
): Promise<void> {
  const ts = profile.language === 'ts';
  const extension = ts ? 'ts' : 'js';

  const steps = [
    {
      stem: 'src/hooks.server',
      marker: /uiThemeHandle\(/,
      content: `import { uiThemeHandle } from '@ui-theme/svelte/sveltekit';\n\nexport const handle = uiThemeHandle(${svelteOptions});\n`,
      step: 'Add uiThemeHandle() from @ui-theme/svelte/sveltekit to the handle in src/hooks.server. Combine it with your handle through sequence() from @sveltejs/kit/hooks.',
    },
    {
      stem: 'src/routes/+layout.server',
      marker: /readUITheme\(/,
      content: `${ts ? "import type { LayoutServerLoad } from './$types';\n" : ''}import { readUITheme } from '@ui-theme/svelte/sveltekit';\n\nexport const load${ts ? ': LayoutServerLoad' : ''} = ({ cookies }) => ({\n  uiTheme: readUITheme(cookies, ${svelteOptions}),\n});\n`,
      step: 'Return uiTheme: readUITheme(cookies) from @ui-theme/svelte/sveltekit in the load function of src/routes/+layout.server.',
    },
  ];

  for (const { stem, marker, content, step } of steps) {
    const entry = await firstFile(
      ['ts', 'js'].map((ext) => join(profile.cwd, `${stem}.${ext}`))
    );

    if (!entry)
      files.push(
        await planFile(
          profile,
          join(profile.cwd, `${stem}.${extension}`),
          content
        )
      );
    else if (!marker.test(entry.content)) manual.push(step);
  }

  const layout = join(profile.cwd, 'src/routes/+layout.svelte');
  const existing = await readOptional(layout);

  if (existing === undefined)
    files.push(
      await planFile(
        profile,
        layout,
        `<script${ts ? ' lang="ts"' : ''}>\n  import { provideUITheme } from '@ui-theme/svelte';\n  import { cookieStorage } from '@ui-theme/svelte/sveltekit';\n\n  let { data, children } = $props();\n\n  provideUITheme(() => ({ ...data.uiTheme, storage: cookieStorage }));\n</script>\n\n{@render children()}\n`
      )
    );
  else if (!/provideUITheme\(/.test(existing))
    manual.push(
      'Call provideUITheme(() => ({ ...data.uiTheme, storage: cookieStorage })) in src/routes/+layout.svelte.'
    );
}

export async function planInit(
  profile: ProjectProfile,
  options: PlanOptions = {}
): Promise<InstallPlan> {
  const files: PlannedFile[] = [],
    manualSteps: string[] = [];

  const setups = await detectThemeSetup(profile),
    label = labelFor(setups),
    choices = choicesFor(setups, profile);

  let choice: ExistingChoice | undefined, conversion: Conversion | undefined;

  if (setups.length) {
    choice =
      options.existing ??
      (choices.length > 1
        ? await options.chooseExisting?.(setups, choices)
        : undefined) ??
      choices[0];

    if (!choices.includes(choice)) {
      manualSteps.push(messages.invalidChoice(choice, label));
      choice = 'manual';
    }

    if (choice === 'convert') {
      const result = await convert(profile, setups[0]);

      if (result instanceof ConversionRefusal) {
        manualSteps.push(result.message);
        choice = 'manual';
      } else {
        conversion = result;

        for (const file of conversion.files)
          files.push(await planFile(profile, file.path, file.content));
      }
    }
  }

  const converted = Boolean(conversion?.files.length);

  const utility = await planSharedUtils(profile, options);
  profile = utility.profile;
  files.push(utility.file);
  manualSteps.push(...utility.manualSteps);

  const original = await readOptional(profile.cssFile);

  if (original === undefined)
    throw new Error('Existing Tailwind CSS file is required');
  let css = transformVariables(original, profile.colorFormat);

  if (profile.tailwind === 4)
    css = transformTailwind4(css, profile.colorFormat);
  else {
    if (!profile.tailwindConfigFile)
      throw new Error('Existing Tailwind 3 config is required');
    const config = await readOptional(profile.tailwindConfigFile);

    if (config === undefined)
      throw new Error('Tailwind configuration does not exist');
    files.push(
      await planFile(
        profile,
        profile.tailwindConfigFile,
        transformTailwind3(config, profile.colorFormat, css)
      )
    );
  }

  const layer = baseCssLayer(
    profile.base,
    registryFramework(profile.framework)
  );

  if (layer) css = declareLayer(css, layer);

  files.push(await planFile(profile, profile.cssFile, css));

  const providerSteps = manualSteps.length;

  try {
    if (choice === 'manual') manualSteps.push(manualStep(setups));
    else if (profile.framework === 'nuxt')
      await nuxtModule(profile, files, manualSteps);
    else if (profile.framework === 'vite-vue')
      await vueProvider(profile, files, manualSteps);
    else if (profile.framework === 'vite-svelte')
      await svelteProvider(profile, files, manualSteps);
    else if (profile.framework === 'sveltekit')
      await svelteKitSetup(profile, files, manualSteps);
    else if (profile.framework === 'vite-solid')
      await solidProvider(profile, files, manualSteps);
    else if (profile.framework === 'angular')
      await angularProvider(profile, files, manualSteps);
    else if (choice === 'alongside') {
      const separate = await separateProvider(profile);
      files.push(separate);
      manualSteps.push(
        messages.alongside(displayPath(profile.cwd, separate.path))
      );
    } else if (!converted)
      await reactProvider(profile, files, manualSteps, options);
  } catch (error) {
    manualSteps.push(error instanceof Error ? error.message : String(error));
  }

  if (
    manualSteps.length > providerSteps &&
    choice !== 'manual' &&
    choice !== 'alongside'
  )
    manualSteps.push(messages.manual());

  if (
    converted &&
    setups[0].kind === 'next-themes' &&
    targetFor(profile.framework).kind === 'react' &&
    reactTarget(profile).headScript
  )
    manualSteps.push(messages.tanstackScript());

  if (!options.noConfig)
    files.push(
      await planFile(
        profile,
        profile.configFile,
        serializeConfig(profile, await readConfig(profile.cwd))
      )
    );

  const plan: InstallPlan = {
    profile,
    files,
    manualSteps,
    ...(choice && {
      existing: {
        label,
        kinds: setups.map((setup) => setup.kind),
        choice,
        files: conversion?.files.length ?? 0,
        remove: conversion?.remove ?? [],
        evidence: setups.flatMap((setup) => setup.evidence),
      },
    }),
    dependencies: await missingDependencies(
      profile,
      [
        ...runtimeDependencies(profile.framework, options.overrides),
        ...(utility.owner.cwd === profile.cwd ? utility.dependencies : []),
      ],
      [...runtimePackages],
      {},
      new Set(options.overrides?.keys())
    ),
  };

  if (utility.owner.cwd !== profile.cwd)
    plan.dependencyInstalls = [
      {
        profile: utility.owner,
        dependencies: await missingDependencies(
          utility.owner,
          utility.dependencies
        ),
      },
    ];

  return plan;
}
