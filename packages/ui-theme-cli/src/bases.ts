/**
 * The component bases (primitive libraries) that UI-Theme controls are built
 * on. This list is the single source of truth: the registry build, the CLI,
 * the repository scripts and the website all derive from it.
 *
 * A base and a framework are separate dimensions. One base can support more
 * than one framework; never infer the framework from a base id.
 */

import semver from 'semver';

export interface RegistryFrameworkDefinition {
  id: string;
  label: string;
  languages: readonly ('ts' | 'js')[];
  // the @ui-theme package that the controls of this framework import
  runtime: string;
}

// the registry emits frameworks in this order.
const registryFrameworkDefinitions = [
  {
    id: 'react',
    label: 'React',
    languages: ['ts', 'js'],
    runtime: '@ui-theme/react',
  },
  {
    id: 'vue',
    label: 'Vue',
    languages: ['ts', 'js'],
    runtime: '@ui-theme/vue',
  },
  {
    id: 'svelte',
    label: 'Svelte',
    languages: ['ts', 'js'],
    runtime: '@ui-theme/svelte',
  },
  {
    id: 'solid',
    label: 'Solid',
    languages: ['ts', 'js'],
    runtime: '@ui-theme/solid',
  },
  // angular components are typescript classes, so there is no javascript variant
  {
    id: 'angular',
    label: 'Angular',
    languages: ['ts'],
    runtime: '@ui-theme/angular',
  },
] as const satisfies readonly RegistryFrameworkDefinition[];

export type RegistryFramework =
  (typeof registryFrameworkDefinitions)[number]['id'];

export const registryFrameworks: readonly RegistryFramework[] =
  registryFrameworkDefinitions.map((framework) => framework.id);

// SAFETY: the entries cover every registry framework id.
export const frameworkLabels = Object.fromEntries(
  registryFrameworkDefinitions.map((framework) => [
    framework.id,
    framework.label,
  ])
) as Record<RegistryFramework, string>;

export const coreRuntime = '@ui-theme/core';

export function runtimePackage(framework: RegistryFramework): string {
  return registryFrameworkDefinitions.find((item) => item.id === framework)!
    .runtime;
}

export const runtimePackages: readonly string[] = [
  coreRuntime,
  ...registryFrameworkDefinitions.map((framework) => framework.runtime),
];

export function registryFrameworkLanguages(
  framework: RegistryFramework
): readonly ('ts' | 'js')[] {
  return registryFrameworkDefinitions.find((item) => item.id === framework)!
    .languages;
}

export interface AppFrameworkDefinition {
  id: string;
  registry: RegistryFramework;
  package: string;
  // a vite framework applies only when no other framework package matches.
  vite?: string;
  // the import alias the framework provides when the app config names none.
  alias?: { prefix: string; directory: string };
}

const appFrameworkDefinitions = [
  { id: 'vite-react', registry: 'react', package: 'vite', vite: 'react' },
  { id: 'vite-vue', registry: 'vue', package: 'vite', vite: 'vue' },
  { id: 'next', registry: 'react', package: 'next' },
  { id: 'tanstack', registry: 'react', package: '@tanstack/react-start' },
  { id: 'nuxt', registry: 'vue', package: 'nuxt' },
  { id: 'vite-svelte', registry: 'svelte', package: 'vite', vite: 'svelte' },
  {
    id: 'sveltekit',
    registry: 'svelte',
    package: '@sveltejs/kit',
    alias: { prefix: '$lib', directory: 'src/lib' },
  },
  { id: 'vite-solid', registry: 'solid', package: 'vite', vite: 'solid-js' },
  { id: 'angular', registry: 'angular', package: '@angular/core' },
] as const satisfies readonly AppFrameworkDefinition[];

export type Framework = (typeof appFrameworkDefinitions)[number]['id'];

export const frameworks: readonly Framework[] = appFrameworkDefinitions.map(
  (framework) => framework.id
);

const appFramework = (framework: Framework): AppFrameworkDefinition =>
  appFrameworkDefinitions.find((item) => item.id === framework)!;

export function registryFramework(framework: Framework): RegistryFramework {
  return appFramework(framework).registry;
}

export function frameworkPackage(framework: Framework): string {
  return appFramework(framework).package;
}

export function frameworkAlias(
  framework: Framework
): { prefix: string; directory: string } | undefined {
  return appFramework(framework).alias;
}

export function frameworkCandidates(
  dependencies: Record<string, string>
): Framework[] {
  const choices: Framework[] = appFrameworkDefinitions.flatMap((framework) =>
    !('vite' in framework) && dependencies[framework.package]
      ? [framework.id]
      : []
  );

  if (!choices.length && dependencies.vite)
    for (const framework of appFrameworkDefinitions)
      if ('vite' in framework && dependencies[framework.vite])
        choices.push(framework.id);

  return choices;
}

export interface BaseFrameworkSupport {
  /** The template folder, relative to the registry `src/templates` folder. */
  templates: string;
  /** The primitive packages that the templates import. */
  packages: readonly string[];
  /**
   * More package names that show the base is installed. A name that ends in
   * `/` matches every package in that scope. `packages` also detect the base.
   */
  detect?: readonly string[];
  /** Absent when no shadcn style selects this base. */
  shadcn?: {
    /** Full shadcn style names that select this base. */
    styles?: readonly string[];
    /** Prefix of shadcn style names that select this base, such as `base-`. */
    prefix?: string;
    /** Select this base for a shadcn style that no base claims. */
    fallback?: boolean;
  };
  /** Requirements for the app, such as a minimum framework version. */
  requires?: {
    /** A package of the app, such as `react`. */
    package: string;
    /** The semver range the installed package must satisfy. */
    range: string;
    /** A note for the user when the requirement is not met. */
    note: string;
  };
  /** CSS that the app's global stylesheet must hold for this base. */
  css?: {
    /**
     * A cascade layer that the base adds rules to at runtime. The CLI declares
     * it with `@layer <name>;` at the top of the stylesheet, so it comes
     * before every other layer and the app's styles win over it.
     */
    layer: string;
  };
}

export interface BaseDefinition {
  id: string;
  /** The product name, such as `Radix UI`. */
  displayName: string;
  /** A short name for tight labels, such as `Radix`. */
  shortName: string;
  frameworks: Partial<Record<RegistryFramework, BaseFrameworkSupport>>;
}

const builtInBases = [
  {
    id: 'base-ui',
    displayName: 'Base UI',
    shortName: 'Base UI',
    frameworks: {
      react: {
        templates: 'react/base-ui',
        packages: ['@base-ui/react'],
        detect: ['@base-ui-components/react'],
        shadcn: { prefix: 'base-' },
      },
    },
  },
  {
    id: 'radix',
    displayName: 'Radix UI',
    shortName: 'Radix',
    frameworks: {
      react: {
        templates: 'react/radix',
        packages: ['radix-ui'],
        detect: ['@radix-ui/'],
        shadcn: {
          // When an app on Tailwind 4 selects new-york, shadcn installs the
          // files from new-york-v4.
          styles: ['new-york', 'new-york-v4', 'default'],
          prefix: 'radix-',
          fallback: true,
        },
      },
    },
  },
  {
    id: 'reka',
    displayName: 'Reka UI',
    shortName: 'Reka',
    frameworks: {
      vue: {
        templates: 'vue/reka',
        packages: ['reka-ui'],
      },
    },
  },
  {
    id: 'ui-sdk',
    displayName: 'UI SDK',
    shortName: 'UI SDK',
    frameworks: {
      react: {
        templates: 'react/ui-sdk',
        packages: ['@ui-sdk/react'],
        shadcn: { prefix: 'ui-sdk-' },
        requires: {
          package: 'react',
          range: '>=19',
          note: 'Upgrade React to 19, or choose another base with --base.',
        },
        css: { layer: 'ui-sdk' },
      },
      vue: {
        templates: 'vue/ui-sdk',
        packages: ['@ui-sdk/vue'],
        css: { layer: 'ui-sdk' },
      },
      svelte: {
        templates: 'svelte/ui-sdk',
        packages: ['@ui-sdk/svelte'],
        requires: {
          package: 'svelte',
          range: '>=5.33',
          note: 'Upgrade Svelte to 5.33 or later.',
        },
        css: { layer: 'ui-sdk' },
      },
      solid: {
        templates: 'solid/ui-sdk',
        packages: ['@ui-sdk/solid'],
        requires: {
          package: 'solid-js',
          range: '>=2',
          note: 'Upgrade Solid to 2.0 or later.',
        },
        css: { layer: 'ui-sdk' },
      },
      angular: {
        templates: 'angular/ui-sdk',
        packages: ['@ui-sdk/angular'],
        requires: {
          package: '@angular/core',
          range: '>=21',
          note: 'Upgrade Angular to 21 or later.',
        },
        css: { layer: 'ui-sdk' },
      },
    },
  },
] as const satisfies readonly BaseDefinition[];

export type Base = (typeof builtInBases)[number]['id'];

let activeBases: readonly BaseDefinition[] = builtInBases;

/** The bases in manifest order. The first base of a framework is its default. */
export function baseManifest(): readonly BaseDefinition[] {
  return activeBases;
}

/**
 * Replace the manifest, for tests only. Returns a function that restores the
 * previous manifest.
 */
export function setBaseManifest(bases: readonly BaseDefinition[]): () => void {
  const previous = activeBases;
  activeBases = bases;

  return () => {
    activeBases = previous;
  };
}

// SAFETY: every id comes from the active manifest. `Base` names the built-in
// ids; only a test manifest adds others.
const baseId = (base: BaseDefinition) => base.id as Base;

export function baseIds(): Base[] {
  return activeBases.map(baseId);
}

export function findBase(id: string): BaseDefinition | undefined {
  return activeBases.find((base) => base.id === id);
}

/** The bases that support a framework, in manifest order. */
export function basesFor(framework: RegistryFramework): Base[] {
  return baseVariants()
    .filter((variant) => variant.framework === framework)
    .map((variant) => variant.base);
}

export function supportsFramework(
  base: string,
  framework: RegistryFramework
): boolean {
  return Boolean(findBase(base)?.frameworks[framework]);
}

/** Every base and framework pair, in registry order. */
export function baseVariants(bases = activeBases): {
  framework: RegistryFramework;
  base: Base;
  support: BaseFrameworkSupport;
}[] {
  return bases.flatMap((base) =>
    registryFrameworks.flatMap((framework) => {
      const support = base.frameworks[framework];

      return support ? [{ framework, base: baseId(base), support }] : [];
    })
  );
}

/** `--base a`, `--base a or --base b`, `--base a, --base b or --base c` */
export function baseFlagHint(framework: RegistryFramework): string {
  const flags = basesFor(framework).map((base) => `--base ${base}`);

  return flags.length < 2
    ? flags.join('')
    : `${flags.slice(0, -1).join(', ')} or ${flags.at(-1)}`;
}

// Choose the base from the primitives that the app already installs. When the
// app has more than one or none, a shadcn style selects the base: a style that
// a base names or prefixes, else the fallback base. React Aria styles
// (`aria-*`) select nothing. Without either signal, use the framework default.
export function detectBase(
  framework: RegistryFramework,
  dependencies: Record<string, string>,
  style: string | undefined
): Base {
  const names = Object.keys(dependencies);

  const candidates = baseVariants().filter(
    (variant) => variant.framework === framework
  );

  const installed = candidates.filter(({ support }) =>
    [...support.packages, ...(support.detect ?? [])].some((pattern) =>
      pattern.endsWith('/')
        ? names.some((name) => name.startsWith(pattern))
        : names.includes(pattern)
    )
  );

  if (installed.length === 1) return installed[0].base;

  if (style && !style.startsWith('aria-')) {
    const styled =
      candidates.find(({ support }) =>
        support.shadcn?.styles?.includes(style)
      ) ??
      candidates.find(
        ({ support }) =>
          support.shadcn?.prefix && style.startsWith(support.shadcn.prefix)
      ) ??
      candidates.find(({ support }) => support.shadcn?.fallback);

    if (styled) return styled.base;
  }

  return candidates[0].base;
}

/**
 * The message for a requirement of the base that the app does not meet, or
 * undefined. An installed version wins over the declared range. A declared
 * range fails only when no version in it satisfies the requirement, so a dist
 * tag such as `latest` passes.
 */
export function unmetRequirement(
  base: string,
  framework: RegistryFramework,
  app: { installed?: string; declared?: string }
): string | undefined {
  const definition = findBase(base),
    requires = definition?.frameworks[framework]?.requires;

  if (!definition || !requires) return;

  const declared = app.declared?.replace(/^workspace:/, '');

  const found = app.installed
    ? semver.satisfies(app.installed, requires.range, {
        includePrerelease: true,
      })
      ? undefined
      : app.installed
    : declared === undefined
      ? 'not installed'
      : semver.validRange(declared) &&
          !semver.intersects(declared, requires.range)
        ? declared
        : undefined;

  if (found === undefined) return;

  return `${definition.displayName} requires ${requires.package} ${requires.range}; found ${found === 'not installed' ? 'no ' + requires.package : `${requires.package} ${found}`}. ${requires.note}`;
}

/** The cascade layer that a base needs declared in the app's stylesheet. */
export function baseCssLayer(
  base: string,
  framework: RegistryFramework
): string | undefined {
  return findBase(base)?.frameworks[framework]?.css?.layer;
}
