import { render } from '@solidjs/web';
import { UIThemeProvider, useUITheme } from '@ui-theme/solid';
import { AppearanceSelect } from '../shared/AppearanceSelect';

const singleton = new URLSearchParams(location.search).has('singleton');

function Commands() {
  const state = useUITheme();

  return (
    <div>
      <output data-theme={state.theme}>{state.theme}</output>
      <button type="button" onClick={() => state.toggleTheme(true)}>
        Toggle
      </button>
    </div>
  );
}

render(
  () => (
    <UIThemeProvider
      themes={singleton ? ['light'] : ['light', 'system']}
      defaultTheme="light"
      storage={false}
    >
      <AppearanceSelect />
      <Commands />
    </UIThemeProvider>
  ),
  document.getElementById('app')!
);
