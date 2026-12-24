type Query =
  '(prefers-color-scheme: dark)' | '(prefers-reduced-motion: reduce)';

const queries = new Map<string, EventTarget & { matches: boolean }>();

const active = new Set<EventListener>();

function query(media: string) {
  const list =
    queries.get(media) ?? Object.assign(new EventTarget(), { matches: false });

  queries.set(media, list);

  return Object.assign(list, {
    addListener(listener: EventListener) {
      active.add(listener);
      list.addEventListener('change', listener);
    },
    removeListener(listener: EventListener) {
      active.delete(listener);
      list.removeEventListener('change', listener);
    },
  });
}

// react-native-web reads matchMedia when it loads, so import this file first
Object.assign(window, { matchMedia: query });

function set(media: Query, matches: boolean, notify: boolean) {
  const list = query(media);
  list.matches = matches;

  if (notify)
    list.dispatchEvent(Object.assign(new Event('change'), { matches }));
}

export const device = {
  appearanceListeners: () => active.size,
  setAppearance: (value: 'light' | 'dark', { notify = true } = {}) =>
    set('(prefers-color-scheme: dark)', value === 'dark', notify),
  setReducedMotion: (value: boolean) =>
    set('(prefers-reduced-motion: reduce)', value, true),
  setForeground(value: boolean) {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: value ? 'visible' : 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  },
  reset() {
    this.setAppearance('light');
    this.setReducedMotion(false);
    this.setForeground(true);
  },
};
