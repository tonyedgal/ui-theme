import { getContext, onDestroy, onMount, setContext, tick } from 'svelte';
import { createSubscriber } from 'svelte/reactivity';
import { createThemeController, preloadThemeLogo } from '@ui-theme/core';
import type { Theme } from '@ui-theme/core';
import type {
  ThemeTrigger,
  TransitionOptions,
  TransitionSettings,
  UIThemeOptions,
} from './types';

const themeKey = Symbol('@ui-theme/svelte');

function createSvelteThemeController(options: UIThemeOptions) {
  const controller = createThemeController(options, {
    onBrowserStorageError: () => {},
    commit: async (update) => {
      update();
      await tick();
    },
  });

  // the server snapshot holds until mount, so hydration matches the server html.
  let snapshot = controller.getServerSnapshot();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const unsubscribe = controller.subscribe(() => {
    snapshot = controller.getSnapshot();
    notify();
  });

  const track = createSubscriber((update) => {
    listeners.add(update);

    return () => {
      listeners.delete(update);
    };
  });

  return {
    controller,
    read: () => {
      track();

      return snapshot;
    },
    mount: () => {
      controller.mount();
      snapshot = controller.getSnapshot();
      notify();
    },
    dispose: () => {
      controller.dispose();
      unsubscribe();
    },
  };
}

type SvelteThemeController = ReturnType<typeof createSvelteThemeController>;

// a function keeps props out of the component scope, so svelte reads them lazily.
export function provideUITheme(
  options: UIThemeOptions | (() => UIThemeOptions) = {}
) {
  const instance = createSvelteThemeController(
    options instanceof Function ? options() : options
  );

  setContext(themeKey, instance);
  onMount(instance.mount);
  onDestroy(instance.dispose);
}

const settingsOf = (settings: TransitionSettings): TransitionOptions =>
  settings instanceof Function ? settings() : settings;

export function useUITheme(settings: TransitionSettings = {}) {
  const instance = getContext<SvelteThemeController | undefined>(themeKey);

  if (!instance)
    throw new Error(
      'useUITheme requires provideUITheme() in a parent component.'
    );
  const { controller } = instance;

  onMount(() => {
    const current = settingsOf(settings);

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

    return { ...settingsOf(settings), ...trigger };
  };

  const switchTheme = (theme: Theme, input?: ThemeTrigger) =>
    controller.switchTheme(theme, inputOptions(input));

  const switchColorTheme = (theme: string, input?: ThemeTrigger) =>
    controller.switchColorTheme(theme, inputOptions(input));

  return {
    get theme() {
      return instance.read().theme;
    },
    get resolvedTheme() {
      return instance.read().resolvedTheme;
    },
    get colorTheme() {
      return instance.read().colorTheme;
    },
    get mounted() {
      return instance.read().mounted;
    },
    get themes() {
      return instance.read().themes;
    },
    get colorThemes() {
      return instance.read().colorThemes;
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
    isColorThemeActive: (theme: string) => instance.read().colorTheme === theme,
  };
}

export const useTheme = useUITheme;
