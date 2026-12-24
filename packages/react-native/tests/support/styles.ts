import type { ThemeColors } from '@ui-theme/react-native';
import { themeVariableNames } from '@ui-theme/react-native';

// SAFETY: each value is an own key of themeVariableNames.
const keys = Object.keys(themeVariableNames) as (keyof ThemeColors)[];

export function cssPalette(accent: string) {
  // SAFETY: the entries cover every key.
  return Object.fromEntries(
    keys.map((key, index) => [
      key,
      key === 'accent' ? accent : `#00000${index}`,
    ])
  ) as Record<keyof ThemeColors, string>;
}

export function addThemeClass(
  name: string,
  colors: Partial<Record<keyof ThemeColors, string>>
) {
  const style = document.head.appendChild(document.createElement('style'));

  const variables = keys.flatMap((key) =>
    colors[key] ? [`${themeVariableNames[key]}: ${colors[key]};`] : []
  );

  style.textContent = `.${name} { ${variables.join(' ')} }`;
}

export const readVariable = (element: Element, key: keyof ThemeColors) =>
  getComputedStyle(element).getPropertyValue(themeVariableNames[key]).trim();
