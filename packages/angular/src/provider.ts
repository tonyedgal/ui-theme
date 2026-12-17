import {
  ApplicationRef,
  DestroyRef,
  InjectionToken,
  afterNextRender,
  computed,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
  untracked,
  type EnvironmentProviders,
} from '@angular/core';
import { createThemeController, preloadThemeLogo } from '@ui-theme/core';
import type { Theme } from '@ui-theme/core';
import type {
  ThemeTrigger,
  TransitionOptions,
  TransitionSettings,
  UIThemeOptions,
} from './types';

function createAngularThemeController(options: UIThemeOptions) {
  const app = inject(ApplicationRef);

  const controller = createThemeController(options, {
    onBrowserStorageError: () => {},
    // the view transition captures the dom, so render the change now
    commit: (update) => {
      update();
      app.tick();
    },
  });

  // the server snapshot holds until mount, so hydration matches the server html.
  const snapshot = signal(controller.getServerSnapshot());

  const unsubscribe = controller.subscribe(() =>
    snapshot.set(controller.getSnapshot())
  );

  inject(DestroyRef).onDestroy(() => {
    controller.dispose();
    unsubscribe();
  });

  return {
    controller,
    snapshot: snapshot.asReadonly(),
    mount: () => {
      controller.mount();
      snapshot.set(controller.getSnapshot());
    },
  };
}

type AngularThemeController = ReturnType<typeof createAngularThemeController>;

const UI_THEME = new InjectionToken<AngularThemeController>(
  '@ui-theme/angular'
);

export function provideUITheme(
  options: UIThemeOptions | (() => UIThemeOptions) = {}
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: UI_THEME,
      // a function runs in the injection context, so it can inject REQUEST
      useFactory: () =>
        createAngularThemeController(
          options instanceof Function ? options() : options
        ),
    },
    provideEnvironmentInitializer(() => {
      const instance = inject(UI_THEME);

      // the browser mounts after the first render, so hydration sees the server snapshot
      afterNextRender(() => instance.mount());
    }),
  ]);
}

const settingsOf = (settings: TransitionSettings): TransitionOptions =>
  settings instanceof Function ? settings() : settings;

export function injectUITheme(settings: TransitionSettings = {}) {
  const instance = inject(UI_THEME, { optional: true });

  if (!instance)
    throw new Error(
      'injectUITheme requires provideUITheme() in the application providers.'
    );
  const { controller, snapshot } = instance;

  afterNextRender(() => {
    const current = untracked(() => settingsOf(settings));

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

    return { ...untracked(() => settingsOf(settings)), ...trigger };
  };

  const switchTheme = (theme: Theme, input?: ThemeTrigger) =>
    controller.switchTheme(theme, inputOptions(input));

  const switchColorTheme = (theme: string, input?: ThemeTrigger) =>
    controller.switchColorTheme(theme, inputOptions(input));

  return {
    theme: computed(() => snapshot().theme),
    resolvedTheme: computed(() => snapshot().resolvedTheme),
    colorTheme: computed(() => snapshot().colorTheme),
    mounted: computed(() => snapshot().mounted),
    themes: computed(() => snapshot().themes),
    colorThemes: computed(() => snapshot().colorThemes),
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
    isColorThemeActive: (theme: string) => snapshot().colorTheme === theme,
  };
}
