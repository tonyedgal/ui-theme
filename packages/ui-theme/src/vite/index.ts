import {
  getThemeScript,
  type ThemeBootstrapOptions,
} from '../core/get-theme-script';

export type { ThemeBootstrapOptions } from '../core/get-theme-script';

export type ThemeScriptPluginOptions = ThemeBootstrapOptions & {
  nonce?: string;
};

export interface ThemeScriptTag {
  tag: 'script';
  attrs: Record<string, string>;
  children: string;
  injectTo: 'head-prepend';
}

export interface ThemeScriptPlugin {
  name: string;
  transformIndexHtml: {
    order: 'post';
    handler: () => ThemeScriptTag[];
  };
}

export function themeScript({
  nonce,
  ...options
}: ThemeScriptPluginOptions = {}): ThemeScriptPlugin {
  const children = getThemeScript(options);
  const attrs: Record<string, string> = nonce ? { nonce } : {};

  return {
    name: 'uitheme-web:theme-script',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        { tag: 'script', attrs, children, injectTo: 'head-prepend' },
      ],
    },
  };
}
