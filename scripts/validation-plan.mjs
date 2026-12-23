const products = [
  '@ui-theme/angular',
  '@ui-theme/cli',
  '@ui-theme/core',
  '@ui-theme/react',
  '@ui-theme/react-native',
  '@ui-theme/registry',
  '@ui-theme/solid',
  '@ui-theme/svelte',
  '@ui-theme/vue',
  'uitheme-web',
];

// framework packages built on @ui-theme/core. each has its own browser suite.
// compat: uitheme-web bundles it. registry: registry controls install it.
// website: the website previews use it.
export const adapters = [
  {
    name: 'react',
    package: '@ui-theme/react',
    directory: 'packages/react/',
    compat: true,
    registry: true,
  },
  {
    name: 'vue',
    package: '@ui-theme/vue',
    directory: 'packages/vue/',
    legacyPackage: 'packages/ui-theme-vue/',
    consumer: true,
    compat: true,
    registry: true,
  },
  {
    name: 'svelte',
    package: '@ui-theme/svelte',
    directory: 'packages/svelte/',
    consumer: true,
    registry: true,
    website: true,
  },
  {
    name: 'solid',
    package: '@ui-theme/solid',
    directory: 'packages/solid/',
    consumer: true,
    registry: true,
    website: true,
  },
  {
    name: 'angular',
    package: '@ui-theme/angular',
    directory: 'packages/angular/',
    consumer: true,
    registry: true,
    website: true,
  },
];

const sources = (adapter) =>
  new RegExp(`^${adapter.directory}(src/|package\\.json$|tsup\\.config)`);

const browserTests = (adapter) =>
  new RegExp(`^${adapter.directory}(tests/|playwright\\.config\\.ts$)`);

export function browserPackage(suite) {
  return adapters.find((adapter) => adapter.name === suite)?.package;
}

export function selectChecks(files, { ci = false } = {}) {
  const packages = new Set();
  const browsers = new Set();
  const consumers = new Set();
  let website = false;

  function web() {
    packages.add('uitheme-web');
    consumers.add('registry');
    website = true;
    browsers.add('website');
  }

  function core() {
    packages.add('@ui-theme/core');
    web();

    for (const adapter of adapters) {
      binding(adapter);

      if (adapter.consumer) consumers.add(adapter.name);
    }
  }

  function binding(adapter) {
    packages.add(adapter.package);
    browsers.add(adapter.name);

    if (adapter.compat) packages.add('uitheme-web');

    if (adapter.registry) consumers.add('registry');
  }

  function native() {
    packages.add('@ui-theme/react-native');
  }

  function all() {
    core();
    native();
    packages.add('@ui-theme/cli');
    packages.add('@ui-theme/registry');
    browsers.add('registry');
    consumers.add('rn');
  }

  for (const file of files) {
    const adapter = adapters.find(
      (item) =>
        file.startsWith(item.directory) ||
        (item.legacyPackage && file.startsWith(item.legacyPackage))
    );

    if (file.startsWith('apps/ui-theme-web/')) {
      website = true;
      browsers.add('website');
    } else if (/^(docs\/|\.changeset\/)|\.(md|txt)$/.test(file)) {
      continue;
    } else if (file.startsWith('packages/core/')) {
      core();
    } else if (adapter && browserTests(adapter).test(file)) {
      packages.add(adapter.package);
      browsers.add(adapter.name);
    } else if (adapter && sources(adapter).test(file)) {
      binding(adapter);

      if (adapter.compat) web();
      else if (adapter.website) {
        website = true;
        browsers.add('website');
      }

      if (adapter.consumer) consumers.add(adapter.name);
    } else if (adapter && file.startsWith(adapter.directory)) {
      packages.add(adapter.package);
    } else if (file.startsWith('packages/ui-theme-cli/')) {
      packages.add('@ui-theme/cli');
      consumers.add('registry');
    } else if (file.startsWith('packages/ui-theme-registry/')) {
      packages.add('@ui-theme/registry');
      packages.add('@ui-theme/cli');
      consumers.add('registry');
      website = true;
      browsers.add('website');
      browsers.add('registry');
    } else if (file.startsWith('packages/ui-theme/')) {
      web();
    } else if (adapter) {
      binding(adapter);
      consumers.add(adapter.name);
    } else if (file.startsWith('packages/react-native/')) {
      native();

      if (
        /package\.json$|tsup\.config|tsconfig|src\/(index|core\/types|expo|nativewind|uniwind|reanimated|screen-transitions)/.test(
          file
        )
      )
        consumers.add('rn');
    } else {
      all();
    }
  }

  return {
    packages: [...packages].sort(),
    website,
    browsers: ci ? [] : [...browsers].sort(),
    consumers: ci ? [] : [...consumers].sort(),
    tooling: files.some((file) =>
      /^(scripts\/|\.github\/|\.husky\/|package\.json$|pnpm-lock\.yaml$)/.test(
        file
      )
    ),
    products,
  };
}
