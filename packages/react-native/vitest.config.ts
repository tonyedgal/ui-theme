import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

const project = (name: string, include: string, reactNative: string) => ({
  define: { __DEV__: 'true' },
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: reactNative },
      { find: /^@ui-theme\/react-native$/, replacement: path('src/index.ts') },
      { find: '@expo/ui', replacement: path('tests/support/expo-ui.tsx') },
      {
        find: '@shopify/react-native-skia',
        replacement: path('tests/support/skia.tsx'),
      },
      {
        find: /^react-native-reanimated$/,
        replacement: path('tests/support/reanimated.ts'),
      },
      {
        find: 'react-native-worklets',
        replacement: path('tests/support/worklets.ts'),
      },
    ],
  },
  test: {
    name,
    include: [include],
    server: { deps: { inline: ['nativewind', 'react-native-css', 'uniwind'] } },
  },
});

export default defineConfig({
  test: {
    projects: [
      project('web', 'tests/*.test.{ts,tsx}', 'react-native-web'),
      project(
        'ios',
        'tests/ios/*.test.tsx',
        path('tests/support/react-native-ios.tsx')
      ),
    ],
  },
});
