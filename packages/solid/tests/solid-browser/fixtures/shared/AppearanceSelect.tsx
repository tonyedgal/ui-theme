import { useUITheme } from '@ui-theme/solid';
import { ThemeSelect } from './ThemeSelect';

export function AppearanceSelect() {
  const theme = useUITheme();

  return (
    <ThemeSelect
      label="Theme"
      value={theme.theme}
      options={theme.themes}
      disabled={!theme.mounted}
      onSelect={(value, element) => {
        const selected = theme.themes.find((option) => option === value);

        if (selected) void theme.switchTheme(selected, { element });
      }}
    />
  );
}
