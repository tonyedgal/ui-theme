import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    next: 'src/next.ts',
    'next-server': 'src/next-server.ts',
    tanstack: 'src/tanstack.ts',
  },
  format: ['cjs', 'esm'],
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  minify: true,
  external: ['react', 'react-dom', 'react/jsx-runtime', /^@ui-theme\/core/],
});
