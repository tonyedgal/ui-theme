import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { build, type Plugin } from 'vite';
import { themeScript } from '@ui-theme/core/vite';

const otherHeadScript: Plugin = {
  name: 'other-head-script',
  transformIndexHtml: () => [
    {
      tag: 'script',
      children:
        'document.documentElement.dataset.otherSaw=document.documentElement.className',
      injectTo: 'head-prepend',
    },
  ],
};

test('themeScript() runs first in the built index.html head', async ({
  page,
}) => {
  const root = mkdtempSync(join(tmpdir(), 'uitheme-vite-plugin-'));

  try {
    writeFileSync(
      join(root, 'index.html'),
      '<!doctype html><html><head><meta charset="UTF-8" /><title>Vite plugin</title></head><body><script type="module" src="/main.js"></script></body></html>'
    );
    writeFileSync(join(root, 'main.js'), 'document.body.dataset.app="ran";');

    await build({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        otherHeadScript,
        themeScript({ colorThemes: ['default', 'ocean'], nonce: 'abc123' }),
      ],
    });

    const html = readFileSync(join(root, 'dist/index.html'), 'utf8');

    await page.goto('/bootstrap.html');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('color-theme', 'ocean');
    });
    await page.setContent(html);

    const head = await page.evaluate(() => {
      const first = document.head.firstElementChild;

      return {
        tag: first?.tagName,
        nonce: first instanceof HTMLScriptElement ? first.nonce : null,
        classes: [...document.documentElement.classList].sort(),
        otherSaw: document.documentElement.dataset.otherSaw,
      };
    });

    expect(head).toEqual({
      tag: 'SCRIPT',
      nonce: 'abc123',
      classes: ['dark', 'theme-ocean'],
      otherSaw: 'dark theme-ocean',
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
