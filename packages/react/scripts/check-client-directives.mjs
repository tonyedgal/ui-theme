import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const directive = /^["']use client["'];?\r?\n/;

const entries = {
  index: true,
  next: true,
  'next-server': false,
  tanstack: false,
};

for (const [entry, client] of Object.entries(entries)) {
  for (const ext of ['js', 'cjs']) {
    const file = `dist/${entry}.${ext}`;
    assert.equal(
      directive.test(readFileSync(file, 'utf8')),
      client,
      `${file} ${client ? 'must' : 'must not'} start with "use client"`
    );
  }
}

console.log('"use client" is on the index and next entries only.');
