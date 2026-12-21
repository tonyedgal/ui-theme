import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// packs a workspace package and unpacks it as node_modules/<name> in the consumer folder
export const installPacked = (packageRoot, consumer, name) => {
  const archives = mkdtempSync(join(consumer, '.pack-'));
  execFileSync('pnpm', ['pack', '--pack-destination', archives], {
    stdio: 'pipe',
    cwd: packageRoot,
  });
  const archive = readdirSync(archives).find((file) => file.endsWith('.tgz'));
  assert.ok(archive, `${name} was not packed`);
  const target = join(consumer, 'node_modules', name);
  mkdirSync(target, { recursive: true });
  execFileSync('tar', [
    '-xzf',
    join(archives, archive),
    '-C',
    target,
    '--strip-components=1',
  ]);

  return target;
};
