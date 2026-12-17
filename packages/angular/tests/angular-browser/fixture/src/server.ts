import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  AngularNodeAppEngine,
  createWebRequestFromNodeRequest,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import { withUITheme } from '@ui-theme/angular/ssr';
import { COLOR_THEMES } from './app/themes';

const browser = fileURLToPath(new URL('../browser', import.meta.url));

const engine = new AngularNodeAppEngine();

const types = new Map([
  ['.js', 'text/javascript'],
  ['.css', 'text/css'],
]);

const server = createServer((request, response) => {
  const file = join(browser, (request.url ?? '/').split('?')[0]!);

  if (
    file.startsWith(browser) &&
    existsSync(file) &&
    statSync(file).isFile() &&
    !file.endsWith('.html')
  ) {
    response.setHeader(
      'content-type',
      types.get(extname(file)) ?? 'application/octet-stream'
    );
    createReadStream(file).pipe(response);

    return;
  }

  const nonce = randomBytes(16).toString('base64');
  const web = createWebRequestFromNodeRequest(request);

  engine
    .handle(request)
    .then(async (rendered) => {
      // the index.html nonce is a fixed placeholder; each response gets its own
      const html = rendered
        ? new Response(
            (await rendered.text()).replaceAll('uitheme-fixture-nonce', nonce),
            rendered
          )
        : null;

      const themed = await withUITheme(html, web, {
        colorThemes: COLOR_THEMES,
      });

      if (!themed) {
        response.statusCode = 404;
        response.end();

        return;
      }

      themed.headers.set(
        'content-security-policy',
        `script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'`
      );
      await writeResponseToNodeResponse(themed, response);
    })
    .catch((error: Error) => {
      console.error(error);
      response.statusCode = 500;
      response.end();
    });
});

if (isMainModule(import.meta.url))
  server.listen(Number(process.env['PORT'] ?? 4286), '127.0.0.1');
