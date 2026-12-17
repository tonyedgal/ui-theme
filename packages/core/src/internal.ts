// private to the @ui-theme packages; append-only within a major version
export { js, DARK, themeScript } from './theme-script';

export { getThemeLogoOptions } from './logo';

export { createStyle } from './style';

export { resolveThemeConfig } from './config';

// cookie helpers for the server entries of the framework packages
export {
  cookieStorage,
  htmlClass,
  parseCookies,
  readThemeCookies,
  themeClasses,
  type ThemeCookies,
  type UIThemeServerOptions,
} from './cookies';
