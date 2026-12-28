'use client';

import { useId, useRef, useState, type SubmitEvent } from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, Trash2, X } from 'lucide-react';
import { Dialog } from '@base-ui/react/dialog';
import { useUITheme } from '@ui-theme/react';
import { Button } from './ui/button';
import { CodeBlock } from './docs/code-block';
import { palettes } from './site-theme';
import { useImportedThemes } from '@/hooks/use-imported-themes';
import { setImportedThemes, type ImportedTheme } from '@/lib/imported-themes';
import {
  ThemeImportError,
  createTheme,
  readThemeCss,
  themeCss,
  themeFonts,
  themeKey,
  usesHslChannels,
} from '@/lib/theme-import';
import { fetchTheme, findThemeLink } from '@/lib/theme-link';

const placeholder = `:root {
  --background: 0 0% 100%;
  --foreground: oklch(0.52 0.13 144.17);
  --primary: #3e2723;
}

.dark {
  --background: 222.2 84% 4.9%;
  --primary: rgb(46, 125, 50);
}`;

const fieldStyles =
  'w-full min-w-0 rounded-md border border-border-strong bg-background px-3 py-2 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive sm:text-sm';

function ThemeCode({
  theme,
  notes,
}: {
  theme: ImportedTheme;
  notes: string[];
}) {
  const fonts = themeFonts(theme);

  const messages = [
    ...notes,
    ...(usesHslChannels(theme)
      ? [
          'This theme stores HSL channels, such as 0 0% 100%. Your CSS must read them with hsl(var(--background)).',
        ]
      : []),
    ...(fonts.length
      ? [
          `This theme uses ${fonts.join(', ')}. Load these fonts in your project.`,
        ]
      : []),
  ];

  return (
    <div className="min-w-0 space-y-5">
      {messages.length > 0 && (
        <ul className="space-y-2 rounded-md bg-muted p-3 text-sm text-foreground [overflow-wrap:anywhere]">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      <section className="min-w-0 space-y-2">
        <h3 className="text-sm font-medium">1. Add the CSS</h3>
        <p className="text-sm text-muted-foreground">
          Paste this code after the default theme in your CSS file.
        </p>
        <div
          data-testid="theme-css"
          className="overflow-hidden rounded-lg border [&_pre]:max-h-64 [&_pre]:overflow-y-auto"
        >
          <CodeBlock code={themeCss(theme)} />
        </div>
      </section>
      <section className="min-w-0 space-y-2">
        <h3 className="text-sm font-medium">2. Register the theme</h3>
        <p className="text-sm text-muted-foreground">
          Add the key to the <code>colorThemes</code> list in your provider.
        </p>
        <div
          data-testid="theme-provider"
          className="overflow-hidden rounded-lg border"
        >
          <CodeBlock code={`colorThemes={['default', '${theme.name}']}`} />
        </div>
      </section>
    </div>
  );
}

function ImportedThemeList({
  themes,
  onSelect,
  onDelete,
}: {
  themes: readonly ImportedTheme[];
  onSelect: (theme: ImportedTheme) => void;
  onDelete: (theme: ImportedTheme) => void;
}) {
  const [confirming, setConfirming] = useState<string>();

  return (
    <section className="space-y-2 border-t pt-4">
      <h3 className="text-sm font-medium">Imported themes</h3>
      <ul className="divide-y rounded-md border">
        {themes.map((theme) => (
          <li
            key={theme.name}
            className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2"
          >
            <span className="min-w-0 flex-1 truncate text-sm">
              {theme.label}
            </span>
            {confirming === theme.name ? (
              <span className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirming(undefined)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  aria-label={`Confirm delete ${theme.label}`}
                  onClick={() => onDelete(theme)}
                >
                  Delete
                </Button>
              </span>
            ) : (
              <span className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`View code for ${theme.label}`}
                  onClick={() => onSelect(theme)}
                >
                  View code
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${theme.label}`}
                  onClick={() => setConfirming(theme.name)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ThemeImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const imported = useImportedThemes();
  const { colorTheme, setColorTheme, switchColorTheme } = useUITheme();
  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const [source, setSource] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string>();
  const [duplicate, setDuplicate] = useState<string>();
  const [loading, setLoading] = useState(false);

  const [result, setResult] = useState<{
    theme: ImportedTheme;
    notes: string[];
  }>();

  function changeOpen(next: boolean) {
    onOpenChange(next);

    if (next) return;

    request.current++;
    setLoading(false);
    setError(undefined);
    setDuplicate(undefined);
  }

  function edit(update: () => void) {
    update();
    setError(undefined);
    setDuplicate(undefined);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const button = submitRef.current?.getBoundingClientRect();
    const current = ++request.current;
    setError(undefined);
    setLoading(true);

    try {
      const link = findThemeLink(source.trim());

      const loaded = link
        ? await fetchTheme(link)
        : { ...readThemeCss(source), label: undefined };

      // a closed modal cancels the import
      if (current !== request.current) return;

      const title = label.trim() || loaded.label?.trim() || '';

      const { theme, hasDark, unreadable } = createTheme(loaded, title);

      if (!theme.name)
        throw new ThemeImportError(
          title
            ? 'Use at least one letter from a to z or one number in the name.'
            : 'Give the theme a name.'
        );

      if (palettes.includes(theme.name))
        throw new ThemeImportError(
          `${title} is a built-in palette. Use a different name.`
        );

      const existing = imported.find((item) => item.name === theme.name);

      if (existing && duplicate !== theme.name) {
        setLabel(title);
        setDuplicate(theme.name);
        setError(
          `${existing.label} already exists. Replace it, or use a different name.`
        );

        return;
      }

      // the provider ignores a key that it has not received yet
      const saved = flushSync(() =>
        setImportedThemes(
          existing
            ? imported.map((item) => (item === existing ? theme : item))
            : [...imported, theme]
        )
      );

      const notes = [
        ...(hasDark
          ? []
          : [
              'This theme has no dark colors, so dark mode uses the light colors.',
            ]),
        ...(unreadable.length
          ? [
              `This site cannot show ${unreadable.join(', ')}, so it uses the default values. The code still includes these variables.`,
            ]
          : []),
        ...(saved
          ? []
          : [
              'This browser did not save the theme. It goes away when you close the page.',
            ]),
      ];

      setResult({ theme, notes });
      setSource('');
      setLabel('');
      setDuplicate(undefined);
      await switchColorTheme(theme.name, {
        origin: button && {
          x: button.left + button.width / 2,
          y: button.top + button.height / 2,
        },
      });
    } catch (failure) {
      if (current !== request.current) return;
      setError(
        failure instanceof ThemeImportError
          ? failure.message
          : 'The import failed. Check the CSS or the link, then try again.'
      );
    } finally {
      if (current === request.current) setLoading(false);
    }
  }

  function remove(theme: ImportedTheme) {
    if (colorTheme === theme.name) setColorTheme('default');
    setImportedThemes(imported.filter((item) => item !== theme));
  }

  const nameIsMissing = themeKey(label) === '';

  return (
    <Dialog.Root
      open={open}
      onOpenChange={changeOpen}
      onOpenChangeComplete={(next) => {
        if (!next) setResult(undefined);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          forceRender
          className="fixed inset-0 z-70 bg-overlay/30 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
        />
        <Dialog.Popup
          initialFocus={sourceRef}
          className="fixed top-1/2 left-1/2 z-70 flex max-h-[calc(100dvh-1.5rem)] w-[min(36rem,calc(100vw-1.5rem))] -translate-1/2 flex-col rounded-xl border bg-background text-foreground shadow-xl outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5">
            <div className="min-w-0 space-y-1">
              <Dialog.Title className="font-semibold">
                Import theme
              </Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {result
                  ? `Use ${result.theme.label} in your project.`
                  : 'Paste theme CSS, a tweakcn link, or a shadcn create link.'}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [@media(pointer:coarse)]:size-11"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {result ? (
            <>
              <div className="min-h-0 overflow-y-auto overscroll-contain p-5 [scrollbar-width:thin]">
                <ThemeCode theme={result.theme} notes={result.notes} />
              </div>
              <div className="flex justify-between gap-2 border-t px-5 py-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setResult(undefined)}
                >
                  <ArrowLeft aria-hidden="true" />
                  Back
                </Button>
                <Button type="button" onClick={() => changeOpen(false)}>
                  Done
                </Button>
              </div>
            </>
          ) : (
            <form onSubmit={submit} className="flex min-h-0 flex-col">
              <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-5 [scrollbar-width:thin]">
                <div className="space-y-2">
                  <label
                    htmlFor={`${id}-source`}
                    className="block text-sm font-medium"
                  >
                    Theme CSS or link
                  </label>
                  <textarea
                    ref={sourceRef}
                    id={`${id}-source`}
                    required
                    rows={11}
                    value={source}
                    placeholder={placeholder}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(event) =>
                      edit(() => setSource(event.target.value))
                    }
                    className={`${fieldStyles} max-h-[40dvh] resize-none font-mono [scrollbar-width:thin] sm:text-xs sm:leading-5`}
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor={`${id}-name`}
                    className="block text-sm font-medium"
                  >
                    Name
                  </label>
                  <input
                    id={`${id}-name`}
                    value={label}
                    maxLength={40}
                    autoComplete="off"
                    aria-describedby={`${id}-name-help`}
                    onChange={(event) =>
                      edit(() => setLabel(event.target.value))
                    }
                    className={fieldStyles}
                  />
                  <p
                    id={`${id}-name-help`}
                    className="text-xs text-muted-foreground"
                  >
                    {nameIsMissing
                      ? 'A tweakcn link can supply the name.'
                      : `Class: .theme-${themeKey(label)}`}
                  </p>
                </div>
                {error && (
                  <p
                    role="alert"
                    className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-foreground [overflow-wrap:anywhere]"
                  >
                    {error}
                  </p>
                )}
                {imported.length > 0 && (
                  <ImportedThemeList
                    themes={imported}
                    onSelect={(theme) => setResult({ theme, notes: [] })}
                    onDelete={remove}
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 border-t px-5 py-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => changeOpen(false)}
                >
                  Cancel
                </Button>
                <Button ref={submitRef} type="submit" disabled={loading}>
                  {loading ? 'Importing…' : duplicate ? 'Replace' : 'Import'}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
