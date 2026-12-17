import { readFile } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

const port = Number(process.argv[2] ?? 4285);

const vite = await createServer({
  root,
  configFile: `${root}vite.config.ts`,
  appType: 'custom',
  server: { middlewareMode: true },
});

createHttpServer((request, response) => {
  vite.middlewares(request, response, async () => {
    try {
      const template = await vite.transformIndexHtml(
        request.url ?? '/',
        await readFile(`${root}index.html`, 'utf8')
      );

      const { render } = await vite.ssrLoadModule('/entry-server.tsx');
      const page = render();

      response.setHeader('content-type', 'text/html');
      response.end(
        template
          .replace('<!--app-head-->', page.head)
          .replace('<!--app-html-->', page.html)
      );
    } catch (error) {
      vite.ssrFixStacktrace(error);
      response.statusCode = 500;
      response.end(String(error.stack));
    }
  });
}).listen(port, '127.0.0.1');
