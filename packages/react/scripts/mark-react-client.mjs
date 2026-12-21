import { readFile, writeFile } from 'node:fs/promises';

for (const file of [
  'dist/index.js',
  'dist/index.cjs',
  'dist/next.js',
  'dist/next.cjs',
]) {
  const source = await readFile(file, 'utf8');
  await writeFile(file, '"use client";\n' + source);
}
