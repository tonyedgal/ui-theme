import {
  createComponent,
  createContext,
  createSignal,
  flush,
  omit,
  onSettled,
  untrack,
  useContext,
  type Component,
  type ParentProps,
} from 'solid-js';
import { createThemeController, preloadThemeLogo } from '@ui-theme/core';
import type { Theme } from '@ui-theme/core';
import type {
  ThemeTrigger,
  TransitionOptions,
  TransitionSettings,
  UIThemeOptions,
} from './types';

function createSolidThemeController(options: UIThemeOptions) {
  const controller = createThemeController(options, {
    onBrowserStorageError: () => {},
    commit: (update) => {
      update();
      flush();
    },
  });

  // the server snapshot holds until mount, so hydration matches the server html.
  const [snapshot, setSnapshot] = createSignal(controller.getServerSnapshot());

  const unsubscribe = controller.subscribe(() =>
    setSnapshot(controller.getSnapshot())
  );

  return {
    controller,
    snapshot,
    mount: () => {
      controller.mount();
      setSnapshot(controller.getSnapshot());
    },
    dispose: () => {
      controller.dispose();
      unsubscribe();
    },
  };
}

type SolidThemeController = ReturnType<typeof createSolidThemeController>;

// null is an explicit empty default, so a missing provider gives our message
const ThemeContext = createContext<SolidThemeController | null>(null, {
  name: '@ui-theme/solid',
});

export type UIThemeProviderProps = ParentProps<UIThemeOptions>;

export function UIThemeProvider(
  props: UIThemeProviderProps
): ReturnType<Component> {
  // the provider reads its options once, like the other adapters' plugins.
  const instance = createSolidThemeController(
    // omit keeps the children getter unread, so they render inside the context
    untrack(() => ({ ...omit(props, 'children') }))
  );

  onSettled(() => {
    instance.mount();

    return instance.dispose;
  });

  return createComponent(ThemeContext, {
    value: instance,
    get children() {
      return props.children;
    },
  });
}

const settingsOf = (settings: TransitionSettings): TransitionOptions =>
  settings instanceof Function ? settings() : settings;

export function useUITheme(settings: TransitionSettings = {}) {
  const instance = useContext(ThemeContext);

  if (!instance)
    throw new Error(
      'useUITheme requires <UIThemeProvider> in a parent component.'
    );
  const { controller } = instance;

  onSettled(() => {
    const current = untrack(() => settingsOf(settings));

    for (const asset of [current.logo, current.logoLight, current.logoDark])
      if (asset) void preloadThemeLogo(asset);
  });

  const inputOptions = (input?: ThemeTrigger) => {
    const trigger =
      input === true || input === false
        ? { animationOff: input }
        : input && 'currentTarget' in input
          ? {
              element:
                input.currentTarget instanceof Element
                  ? input.currentTarget
                  : null,
              animationOff: input.detail === 0,
            }
          : input;

    return { ...untrack(() => settingsOf(settings)), ...trigger };
  };

  const switchTheme = (theme: Theme, input?: ThemeTrigger) =>
    controller.switchTheme(theme, inputOptions(input));

  const switchColorTheme = (theme: string, input?: ThemeTrigger) =>
    controller.switchColorTheme(theme, inputOptions(input));

  return {
    get theme() {
      return instance.snapshot().theme;
    },
    get resolvedTheme() {
      return instance.snapshot().resolvedTheme;
    },
    get colorTheme() {
      return instance.snapshot().colorTheme;
    },
    get mounted() {
      return instance.snapshot().mounted;
    },
    get themes() {
      return instance.snapshot().themes;
    },
    get colorThemes() {
      return instance.snapshot().colorThemes;
    },
    setTheme: controller.setTheme,
    setColorTheme: controller.setColorTheme,
    switchTheme,
    switchColorTheme,
    toggleTheme: (input?: ThemeTrigger) =>
      controller.toggleTheme(inputOptions(input)),
    toggleLightTheme: (input?: ThemeTrigger) =>
      controller.toggleLightTheme(inputOptions(input)),
    toggleDarkTheme: (input?: ThemeTrigger) =>
      controller.toggleDarkTheme(inputOptions(input)),
    toggleColorTheme: (input?: ThemeTrigger) =>
      controller.toggleColorTheme(inputOptions(input)),
    createColorThemeToggle: (theme: string) => (input?: ThemeTrigger) =>
      switchColorTheme(theme, input),
    isColorThemeActive: (theme: string) =>
      instance.snapshot().colorTheme === theme,
  };
}

export const useTheme = useUITheme;
