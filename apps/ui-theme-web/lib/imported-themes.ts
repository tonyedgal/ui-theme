import { COLOR_STORAGE_KEY, COLOR_THEME_PREFIX } from '@ui-theme/core';

export type ThemeVariables = Record<string, string>;

export interface ImportedTheme {
  name: string;
  label: string;
  light: ThemeVariables;
  dark: ThemeVariables;
  css: string;
}

const storageKey = 'imported-themes';

const styleId = 'imported-themes';

const none: readonly ImportedTheme[] = [];

const listeners = new Set<() => void>();

let themes: readonly ImportedTheme[] | undefined;

function readStorage(): readonly ImportedTheme[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? '[]'
    );

    return Array.isArray(stored) ? stored : none;
  } catch {
    return none;
  }
}

function applyStyles(list: readonly ImportedTheme[]) {
  let style = document.getElementById(styleId);

  if (!style) {
    style = document.createElement('style');
    style.id = styleId;
    document.head.append(style);
  }

  style.textContent = list.map((theme) => theme.css).join('\n');
}

function publish(next: readonly ImportedTheme[]) {
  themes = next;
  applyStyles(next);
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) publish(readStorage());
}

export function getImportedThemes() {
  if (typeof window === 'undefined') return none;

  return (themes ??= readStorage());
}

export function subscribeImportedThemes(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(listener);

  return () => {
    listeners.delete(listener);

    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

export function setImportedThemes(next: readonly ImportedTheme[]) {
  let saved = true;

  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    saved = false;
  }

  publish(next);

  return saved;
}

export function followImportedThemes() {
  applyStyles(getImportedThemes());
  window.addEventListener('storage', onStorage);
}

// runs before the first paint, so it adds the styles and class that the provider would add too late
export const importedThemeScript = `(function(){try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||"[]"),p=localStorage.getItem(${JSON.stringify(COLOR_STORAGE_KEY)}),s=document.createElement("style");if(!t.length)return;s.id=${JSON.stringify(styleId)};s.textContent=t.map(function(x){return x.css}).join("\\n");document.head.append(s);if(t.some(function(x){return x.name===p}))document.documentElement.classList.add(${JSON.stringify(COLOR_THEME_PREFIX)}+p)}catch(e){}})()`;
