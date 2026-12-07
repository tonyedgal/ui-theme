import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { UIThemeProvider, type UIThemeProviderProps } from 'uitheme-web/react';

const options: Omit<UIThemeProviderProps, 'children'> = JSON.parse(
  new URLSearchParams(location.search).get('options') ?? '{}'
);

function Mounted() {
  useEffect(() => {
    document.body.dataset.mounted = 'true';
  }, []);

  return null;
}

createRoot(document.getElementById('root')!).render(
  <UIThemeProvider {...options}>
    <Mounted />
  </UIThemeProvider>
);
