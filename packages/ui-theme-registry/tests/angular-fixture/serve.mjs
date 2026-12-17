import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('dist/browser', import.meta.url));

createServer((request, response) => {
  const path = join(site, (request.url ?? '/').split('?')[0]);

  const file =
    path.startsWith(site) && existsSync(path) && statSync(path).isFile()
      ? path
      : join(site, 'index.html');

  response.setHeader(
    'content-type',
    file.endsWith('.js')
      ? 'text/javascript'
      : file.endsWith('.css')
        ? 'text/css'
        : 'text/html'
  );
  response.end(readFileSync(file));
}).listen(Number(process.argv[2] ?? 4288), '127.0.0.1');
