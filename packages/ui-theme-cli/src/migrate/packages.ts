import semver from 'semver';
import { coreRuntime } from '../bases.ts';
import {
  isCall,
  memberName,
  memberObject,
  parseModule,
  walk,
  type t,
} from '../parse.ts';
import { applyEdits, editDependencyBlocks, type Edit } from './rewrite.ts';
import { declaredElsewhere, type PackageManifest } from './runtime.ts';

// each uitheme-web entry point and its @ui-theme entry point
export const packageEntries = new Map([
  ['uitheme-web', '@ui-theme/core'],
  ['uitheme-web/core', '@ui-theme/core'],
  ['uitheme-web/vite', '@ui-theme/core/vite'],
  ['uitheme-web/react', '@ui-theme/react'],
  ['uitheme-web/next', '@ui-theme/react/next'],
  ['uitheme-web/next/server', '@ui-theme/react/next/server'],
  ['uitheme-web/tanstack', '@ui-theme/react/tanstack'],
  ['uitheme-web/vue', '@ui-theme/vue'],
  ['uitheme-web/vue/bootstrap', '@ui-theme/vue/bootstrap'],
  ['uitheme-web/nuxt', '@ui-theme/vue/nuxt'],
]);

// the first release of the @ui-theme packages
const firstVersion = '2.4.0';

const oldModule = /(['"`])uitheme-web(?:\/[^'"`]*)?\1/;

export const nativePackage = '@ui-theme/react-native';

const nativeEntries = new Map(
  [
    '',
    '/core',
    '/expo',
    '/reanimated',
    '/transitions',
    '/nativewind',
    '/uniwind',
    '/package.json',
  ].map((entry) => [`uitheme-rn${entry}`, `${nativePackage}${entry}`])
);

const oldNativeModule = /(['"`])uitheme-rn(?:\/[^'"`]*)?\1/;

const mockCalls = new Set(['jest.mock', 'jest.requireActual', 'vi.mock']);

function isMockCall(callee: t.Node): boolean {
  const object = memberObject(callee);

  return (
    object?.type === 'Identifier' &&
    mockCalls.has(`${object.name}.${memberName(callee)}`)
  );
}

const frameworkPackage = (entry: string) =>
  /^@ui-theme\/(?:react|vue)/.exec(entry)?.[0];

export interface PackageRewrite {
  text: string;
  // the file still names uitheme-web, for example in an unknown entry point
  remaining: boolean;
  remainingNative: boolean;
  // the rewrite changed a uitheme-rn import
  movedNative: boolean;
  // the framework packages that the file imports after the rewrite
  frameworks: string[];
}

function moduleString(node: t.Node): string | undefined {
  if (node.type === 'StringLiteral') return node.value;

  if (node.type === 'TemplateLiteral' && !node.expressions.length)
    return node.quasis[0].value.cooked ?? undefined;
}

function rewriteScript(
  source: string,
  filename: string,
  includeNative: boolean
): PackageRewrite {
  let ast: t.Program;

  try {
    ast = parseModule(filename, source);
  } catch {
    return {
      text: source,
      remaining: oldModule.test(source),
      remainingNative: includeNative && oldNativeModule.test(source),
      movedNative: false,
      frameworks: [],
    };
  }

  const edits: Edit[] = [];
  let movedNative = false;
  const nuxtConfig = /(?:^|[/\\])nuxt\.config\.[cm]?[jt]s$/.test(filename);

  walk(ast, (node, parents) => {
    const value = moduleString(node);

    if (value === undefined) return;
    const parent = parents.at(-1);

    const isModule =
      (!!parent &&
        (((parent.type === 'ImportDeclaration' ||
          parent.type === 'ExportNamedDeclaration' ||
          parent.type === 'ExportAllDeclaration') &&
          parent.source === node) ||
          (parent.type === 'ImportExpression' && parent.source === node) ||
          (isCall(parent) &&
            parent.arguments[0] === node &&
            (parent.callee.type === 'Import' ||
              (parent.callee.type === 'Identifier' &&
                parent.callee.name === 'require') ||
              isMockCall(parent.callee))) ||
          parent.type === 'TSExternalModuleReference' ||
          parent.type === 'TSImportType' ||
          (parent.type === 'TSLiteralType' &&
            parents.at(-2)?.type === 'TSImportType'))) ||
      (nuxtConfig && value === 'uitheme-web/nuxt');

    const next =
      packageEntries.get(value) ??
      (includeNative ? nativeEntries.get(value) : undefined);

    if (!isModule || !next) return;
    movedNative ||= nativeEntries.has(value);
    edits.push({ start: node.start! + 1, end: node.end! - 1, text: next });
  });

  const text = applyEdits(source, edits);

  return {
    text,
    remaining: oldModule.test(text),
    remainingNative: includeNative && oldNativeModule.test(text),
    movedNative,
    frameworks: [...packageEntries.values()]
      .filter((entry) => new RegExp(`(['"\`])${entry}\\1`).test(text))
      .flatMap((entry) => frameworkPackage(entry) ?? []),
  };
}

export function rewritePackageImports(
  source: string,
  filename: string,
  includeNative = false
): PackageRewrite {
  if (filename.endsWith('.css'))
    return {
      text: source,
      remaining: false,
      remainingNative: false,
      movedNative: false,
      frameworks: [],
    };

  if (!filename.endsWith('.vue'))
    return rewriteScript(source, filename, includeNative);
  const edits: Edit[] = [];
  const frameworks = new Set<string>();
  let remaining = false;
  let remainingNative = false;
  let movedNative = false;

  for (const match of source.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
  )) {
    const start = match.index! + match[0].indexOf('>') + 1;
    const result = rewriteScript(match[2], filename + '.ts', includeNative);
    remaining ||= result.remaining;
    remainingNative ||= result.remainingNative;
    movedNative ||= result.movedNative;
    result.frameworks.forEach((name) => frameworks.add(name));
    edits.push({ start, end: start + match[2].length, text: result.text });
  }

  return {
    text: applyEdits(source, edits),
    remaining,
    remainingNative,
    movedNative,
    frameworks: [...frameworks],
  };
}

/** The range of the @ui-theme packages for an app on `uitheme-web@range`. */
export function packageRange(web: string | undefined): string {
  const lowest = web && semver.validRange(web) ? semver.minVersion(web) : null;

  return `^${lowest && semver.gt(lowest, firstVersion) ? lowest.version : firstVersion}`;
}

/**
 * Adds `packages` next to uitheme-web. Removes uitheme-web when no file
 * imports it anymore.
 */
export function rewritePackageManifest(
  source: string,
  packages: string[],
  removeWeb: boolean
): string {
  const manifest: PackageManifest = JSON.parse(source);

  return editDependencyBlocks(source, (values, field) => {
    if (!('uitheme-web' in values)) return;
    const next = { ...values };
    const range = packageRange(values['uitheme-web']);

    for (const name of [coreRuntime, ...packages])
      if (!(name in next) && !declaredElsewhere(manifest, field, name))
        next[name] = range;

    if (removeWeb) delete next['uitheme-web'];

    return next;
  });
}

export function rewriteNativeManifest(
  source: string,
  removeNative: boolean,
  range: string
): string {
  const manifest: PackageManifest = JSON.parse(source);

  return editDependencyBlocks(source, (values, field) => {
    if (!('uitheme-rn' in values)) return;
    const next = { ...values };

    if (
      !(nativePackage in next) &&
      !declaredElsewhere(manifest, field, nativePackage)
    )
      next[nativePackage] = range;

    if (removeNative) delete next['uitheme-rn'];

    return next;
  });
}
