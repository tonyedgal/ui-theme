import type { JSX } from '@solidjs/web';
import { onSettled } from 'solid-js';
import {
  UIThemeProvider,
  useUITheme,
  type ThemeControlTransitionProps,
  type UIThemeOptions,
} from '@ui-theme/solid';
import { ThemeToggle } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/theme-toggle';
import { ThemeSelector } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/theme-selector';
import { ColorThemeSelector } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/color-theme-selector';
import { IconThemeToggle } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/icon-theme-toggle';
import { TactileThemeToggle } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/tactile-theme-toggle';
import { MoonThemeToggle } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/moon-theme-toggle';
import { ThemeSwitcher } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/theme-switcher';
import { ThemeDisclosure } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/theme-disclosure';
import { ColorThemeDisclosure } from '../../../packages/ui-theme-registry/src/templates/solid/ui-sdk/color-theme-disclosure';
import {
  componentDocs,
  componentExamples,
  exampleTransition,
  starPoints,
} from '@/lib/component-docs';
import {
  readPreviewMessage,
  type PreviewMessage,
  type PreviewState,
} from '../lib/preview-protocol';

interface PreviewProps {
  post: (message: PreviewMessage) => void;
  params: Record<string, string>;
}

// decorative: one dot per theme token, painted by the active palette
const swatches = [
  'bg-background',
  'bg-foreground',
  'bg-primary',
  'bg-secondary',
  'bg-accent',
  'bg-muted',
  'bg-border',
];

const attribute = 'data-ui-theme-transition';

function Preview(props: PreviewProps) {
  const ui = useUITheme();
  let root: HTMLDivElement | undefined;
  let latest: PreviewState | undefined;
  let waiting: MutationObserver | undefined;

  const doc = componentDocs.find(
    (item) => item.name === props.params.component
  );

  const example = doc
    ? componentExamples(doc).find((item) => item.id === props.params.example)
    : undefined;

  const transition: ThemeControlTransitionProps = exampleTransition(example);

  const borderStyle = example?.borderStyle ?? 'solid';
  const display = example?.display ?? 'text';

  const control = (): JSX.Element => {
    switch (doc?.name) {
      case 'theme-toggle':
        return (
          <ThemeToggle
            {...transition}
            borderStyle={borderStyle}
            display={display}
          />
        );
      case 'theme-selector':
        return (
          <ThemeSelector
            {...transition}
            borderStyle={borderStyle}
            display={display}
          />
        );
      case 'color-theme-selector':
        return <ColorThemeSelector {...transition} borderStyle={borderStyle} />;
      case 'theme-switcher':
        return <ThemeSwitcher {...transition} borderStyle={borderStyle} />;
      case 'theme-disclosure':
        return (
          <ThemeDisclosure
            {...transition}
            display={display}
            direction={example?.direction}
          />
        );
      case 'color-theme-disclosure':
        return (
          <ColorThemeDisclosure
            {...transition}
            direction={example?.direction}
          />
        );
      case 'icon-theme-toggle':
        return (
          <IconThemeToggle
            {...transition}
            borderStyle={borderStyle}
            effect={example?.effect}
          />
        );
      case 'tactile-theme-toggle':
        return <TactileThemeToggle {...transition} />;
      case 'moon-theme-toggle':
        return (
          <MoonThemeToggle {...transition} variant={example?.variant}>
            {example?.content === 'star' ? (
              <svg viewBox="0 0 24 24" fill="currentColor">
                <polygon points={starPoints} />
              </svg>
            ) : example?.content === 'letter' ? (
              'A'
            ) : undefined}
          </MoonThemeToggle>
        );
      default:
        return null;
    }
  };

  const centered = [
    'theme-toggle',
    'icon-theme-toggle',
    'tactile-theme-toggle',
    'moon-theme-toggle',
    'theme-switcher',
  ].includes(doc?.name ?? '');

  // selectors open a popup inside the frame, so they reserve room for it
  const reserved =
    doc?.category === 'disclosures'
      ? `flex h-96 flex-col ${example?.direction === 'up' ? 'justify-end' : 'justify-start'}`
      : doc?.category === 'selectors'
        ? 'h-64'
        : '';

  function apply() {
    if (!latest) return;
    const { theme, colorTheme } = latest;
    latest = undefined;

    if (theme !== ui.theme) ui.setTheme(theme);

    if (colorTheme !== ui.colorTheme) ui.setColorTheme(colorTheme);
  }

  function onMessage(event: MessageEvent) {
    if (event.origin !== location.origin || event.source !== window.parent)
      return;
    const message = readPreviewMessage(event.data);

    if (message?.type !== 'uitheme-preview:state') return;

    latest = message;

    // a running transition owns the theme; apply the last state once it ends
    if (document.documentElement.hasAttribute(attribute)) {
      if (waiting) return;
      waiting = new MutationObserver(() => {
        if (document.documentElement.hasAttribute(attribute)) return;
        waiting?.disconnect();
        waiting = undefined;
        apply();
      });
      waiting.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [attribute],
      });

      return;
    }

    apply();
  }

  onSettled(() => {
    window.addEventListener('message', onMessage);

    const observer = new ResizeObserver(() => {
      if (root)
        props.post({
          type: 'uitheme-preview:height',
          height: Math.ceil(root.getBoundingClientRect().height),
        });
    });

    if (root) observer.observe(root);
    props.post({ type: 'uitheme-preview:ready' });

    return () => {
      window.removeEventListener('message', onMessage);
      observer.disconnect();
      waiting?.disconnect();
    };
  });

  return (
    <div
      ref={(element) => (root = element)}
      class="flex min-h-30 flex-col gap-4"
      style={{ padding: 'var(--preview-padding, 1rem)' }}
    >
      <div class="flex flex-1 items-center justify-center">
        {doc && (
          <div
            role="region"
            aria-label={`${example?.title ?? 'Default preview'} (UI SDK)`}
            class="mx-auto flex w-full max-w-lg items-center justify-center"
          >
            <div class={`w-full max-w-sm ${reserved}`}>
              {centered ? (
                <div class="flex justify-center">{control()}</div>
              ) : (
                control()
              )}
            </div>
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        data-testid="theme-swatches"
        class="flex shrink-0 items-center justify-center gap-1.5"
      >
        {swatches.map((swatch) => (
          <span
            data-swatch={swatch.slice(3)}
            class={`size-3.5 rounded-full border border-border ${swatch}`}
          />
        ))}
      </div>
    </div>
  );
}

export function App(
  props: PreviewProps & {
    options: UIThemeOptions;
  }
) {
  return (
    <UIThemeProvider {...props.options}>
      <Preview post={props.post} params={props.params} />
    </UIThemeProvider>
  );
}
