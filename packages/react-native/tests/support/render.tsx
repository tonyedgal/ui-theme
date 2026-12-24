import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { useUITheme } from '@ui-theme/react-native';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const roots = new Set<Root>();

export async function render(node: ReactNode) {
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  roots.add(root);
  await act(async () => root.render(node));

  return {
    container,
    rerender: (next: ReactNode) => act(async () => root.render(next)),
    unmount: async () => {
      roots.delete(root);
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

export async function cleanup() {
  for (const root of roots) await act(async () => root.unmount());
  roots.clear();
  document.body.replaceChildren();
}

type Theme = ReturnType<typeof useUITheme>;

export function createProbe() {
  let current: Theme | undefined;

  function Probe() {
    current = useUITheme();

    return null;
  }

  return {
    Probe,
    theme() {
      if (!current) throw new Error('The probe did not render.');

      return current;
    },
  };
}
