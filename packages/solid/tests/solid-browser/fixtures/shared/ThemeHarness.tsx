import { createSignal } from 'solid-js';
import { ThemeAnimationType, useUITheme } from '@ui-theme/solid';
import { AppearanceSelect } from './AppearanceSelect';
import { ThemeSelect } from './ThemeSelect';

const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#34a85a" d="M50 0 100 50 50 100 0 50z"/></svg>')}`;

const title = (value: string) => value[0]!.toUpperCase() + value.slice(1);

export function ThemeHarness() {
  const [effect, setEffect] = createSignal<ThemeAnimationType>(
    ThemeAnimationType.CIRCLE
  );

  const theme = useUITheme(() => ({
    animationType: effect(),
    duration: 600,
    logo,
  }));

  return (
    <main data-ready={String(theme.mounted)}>
      <h1>Theme harness</h1>
      <button
        type="button"
        disabled={!theme.mounted}
        onClick={(event) => theme.toggleTheme(event)}
      >
        Preview transition
      </button>
      <AppearanceSelect />
      <ThemeSelect
        label="Color theme"
        value={theme.colorTheme}
        options={theme.colorThemes}
        disabled={!theme.mounted}
        onSelect={(value, element) =>
          theme.switchColorTheme(value, { element })
        }
      />
      <select
        aria-label="Transition style"
        value={effect()}
        onChange={(event) => {
          const value = event.currentTarget.value;

          const selected = Object.values(ThemeAnimationType).find(
            (option) => option === value
          );

          if (selected) setEffect(selected);
        }}
      >
        {Object.values(ThemeAnimationType).map((value) => (
          <option value={value}>{value}</option>
        ))}
      </select>
      <div>
        {theme.colorThemes.map((palette) => (
          <button
            type="button"
            aria-pressed={String(theme.isColorThemeActive(palette))}
            disabled={!theme.mounted}
            onClick={(event) => theme.createColorThemeToggle(palette)(event)}
          >
            {title(palette)}
          </button>
        ))}
      </div>
    </main>
  );
}
