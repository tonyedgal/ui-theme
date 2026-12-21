import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();

// gzip bytes of each entry plus the chunks it imports, set to measured size + 5%
const budgets = JSON.parse(
  readFileSync(resolve(root, 'size-budget.json'), 'utf8')
);

const closure = (entry) => {
  const files = new Set();

  const visit = (file) => {
    if (files.has(file)) return;
    files.add(file);
    const source = readFileSync(file, 'utf8');

    for (const match of source.matchAll(
      /(?:from\s*|import\s*|require\()\s*['"](\.[^'"]+)['"]/g
    )) {
      visit(resolve(dirname(file), match[1]));
    }
  };

  visit(entry);

  return [...files];
};

let failed = false;

for (const [entry, budget] of Object.entries(budgets)) {
  const files = closure(resolve(root, entry));

  const size = gzipSync(
    Buffer.concat(files.map((file) => readFileSync(file))),
    { level: 9 }
  ).length;

  const ok = size <= budget;
  failed ||= !ok;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${entry}: ${size} / ${budget} gzip bytes (${files.length} files)`
  );
}

if (failed) {
  console.error('An entry grew beyond its size budget.');
  process.exit(1);
}
