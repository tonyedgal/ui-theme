import {
  registryFrameworks,
  type RegistryFramework,
} from '../../../ui-theme-cli/src/bases.ts';

const fixtures: Record<RegistryFramework, () => Promise<void>> = {
  react: async () => {
    await import('./react');
  },
  vue: async () => {
    await import('./vue');
  },
  svelte: async () => {
    await import('./svelte');
  },
};

const framework = new URLSearchParams(location.search).get('framework');

await fixtures[
  registryFrameworks.find((item) => item === framework) ?? 'react'
]();
