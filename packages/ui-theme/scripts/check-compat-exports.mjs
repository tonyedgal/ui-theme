import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// uitheme-web must keep the public api of 2.3.0, the last release before the split.
// node scripts/check-compat-exports.mjs --write <unpacked 2.3.0 package> refreshes the record.
const packageRoot = fileURLToPath(new URL('..', import.meta.url));

const record = join(packageRoot, 'tests/uitheme-web-2.3.0.json');

const writeFrom = process.argv.includes('--write')
  ? resolve(process.argv[process.argv.indexOf('--write') + 1])
  : null;

const target = writeFrom ?? packageRoot;

const typeNames = (file) => {
  const program = ts.createProgram([file], {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    skipLibCheck: true,
    noEmit: true,
  });

  const checker = program.getTypeChecker();
  const symbol = checker.getSymbolAtLocation(program.getSourceFile(file));

  return checker
    .getExportsOfModule(symbol)
    .map((item) => item.name)
    .sort();
};

const runtimeNames = (directory, subpath) => {
  const script = join(directory, 'names.mjs');
  writeFileSync(
    script,
    `import { createRequire } from 'node:module';
    const require = createRequire(import.meta.url);
    const names = (value) => Object.keys(value).filter((key) => key !== '__esModule').sort();
    const result = { esm: names(await import(${JSON.stringify(subpath)})) };
    try { result.cjs = names(require(${JSON.stringify(subpath)})); } catch (error) { result.cjs = error.code; }
    console.log(JSON.stringify(result));`
  );

  return JSON.parse(
    execFileSync(process.execPath, [script], { cwd: directory })
  );
};

const describe = (root) => {
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const directory = mkdtempSync(join(tmpdir(), 'uitheme-compat-'));

  try {
    mkdirSync(join(directory, 'node_modules'));
    const copy = join(directory, 'node_modules/uitheme-web');

    for (const item of ['package.json', 'dist']) {
      cpSync(join(root, item), join(copy, item), { recursive: true });
    }

    for (const name of ['react', 'react-dom', 'vue', 'nuxt']) {
      symlinkSync(
        realpathSync(join(packageRoot, 'node_modules', name)),
        join(directory, 'node_modules', name)
      );
    }

    const entries = {};

    for (const [subpath, target] of Object.entries(manifest.exports)) {
      if (subpath === './package.json') continue;
      const specifier = join('uitheme-web', subpath);
      const types = {};

      for (const condition of ['import', 'require']) {
        const file =
          target[condition]?.types ?? (condition === 'import' && target.types);

        if (file) types[condition] = typeNames(join(copy, file));
      }

      entries[subpath] = { ...runtimeNames(directory, specifier), types };
    }

    return {
      exports: manifest.exports,
      main: manifest.main,
      module: manifest.module,
      types: manifest.types,
      peerDependencies: manifest.peerDependencies,
      peerDependenciesMeta: manifest.peerDependenciesMeta,
      dependencies: manifest.dependencies ?? {},
      entries,
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};

const current = describe(target);

if (writeFrom) {
  writeFileSync(record, JSON.stringify(current, null, 2) + '\n');
  console.log(`Wrote ${record}.`);
} else {
  assert.deepEqual(current, JSON.parse(readFileSync(record, 'utf8')));
  console.log('uitheme-web keeps the exports, formats, and names of 2.3.0.');
}
