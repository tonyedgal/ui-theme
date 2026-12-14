const products = [
  '@ui-theme/registry',
  'uitheme-cli',
  'uitheme-rn',
  'uitheme-web',
];

// framework adapters of uitheme-web that have their own browser suite and
// release consumer. react is the default web suite.
export const adapters = [
  {
    name: 'vue',
    sources: /^packages\/ui-theme\/src\/(vue\/|nuxt\.ts)/,
    browserTests:
      /^packages\/ui-theme\/(tests\/vue-browser\/|playwright\.vue\.config\.ts$)/,
    legacyPackage: 'packages/ui-theme-vue/',
    browserScript: 'test:browser:vue',
  },
];

export function browserScript(suite) {
  return (
    adapters.find((adapter) => adapter.name === suite)?.browserScript ??
    'test:browser'
  );
}

export function selectChecks(files, { ci = false } = {}) {
  const packages = new Set();
  const browsers = new Set();
  const consumers = new Set();
  let website = false;

  function web(shared = false) {
    packages.add('uitheme-web');
    consumers.add('registry');
    browsers.add('web');
    website = true;
    browsers.add('website');

    if (shared) for (const adapter of adapters) binding(adapter);
  }

  function binding(adapter) {
    packages.add('uitheme-web');
    consumers.add('registry');
    browsers.add(adapter.name);
  }

  function native() {
    packages.add('uitheme-rn');
  }

  function all() {
    web(true);
    native();
    packages.add('uitheme-cli');
    packages.add('@ui-theme/registry');
    browsers.add('registry');
    consumers.add('rn');

    for (const adapter of adapters) consumers.add(adapter.name);
  }

  for (const file of files) {
    const adapter = adapters.find(
      (item) =>
        item.browserTests.test(file) ||
        item.sources.test(file) ||
        file.startsWith(item.legacyPackage)
    );

    if (file.startsWith('apps/ui-theme-web/')) {
      website = true;
      browsers.add('website');
    } else if (/^(docs\/|\.changeset\/)|\.(md|txt)$/.test(file)) {
      continue;
    } else if (
      /^(packages\/ui-theme\/src\/core\/|packages\/ui-theme\/package\.json$)/.test(
        file
      )
    ) {
      web(true);

      for (const item of adapters) consumers.add(item.name);
    } else if (adapter?.browserTests.test(file)) {
      binding(adapter);
    } else if (adapter?.sources.test(file)) {
      binding(adapter);
      website = true;
      browsers.add('website');
      consumers.add(adapter.name);
    } else if (file.startsWith('packages/ui-theme-cli/')) {
      packages.add('uitheme-cli');
      consumers.add('registry');
    } else if (file.startsWith('packages/ui-theme-registry/')) {
      packages.add('@ui-theme/registry');
      packages.add('uitheme-cli');
      consumers.add('registry');
      website = true;
      browsers.add('website');
      browsers.add('registry');
    } else if (file.startsWith('packages/ui-theme/')) {
      web();
    } else if (adapter && file.startsWith(adapter.legacyPackage)) {
      binding(adapter);
      consumers.add(adapter.name);
    } else if (file.startsWith('packages/ui-theme-rn/')) {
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
