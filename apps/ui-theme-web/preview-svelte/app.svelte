<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import {
    provideUITheme,
    useUITheme,
    type UIThemeOptions,
  } from '@ui-theme/svelte';
  import ThemeToggle from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/theme-toggle.svelte';
  import ThemeSelector from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/theme-selector.svelte';
  import ColorThemeSelector from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/color-theme-selector.svelte';
  import IconThemeToggle from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/icon-theme-toggle.svelte';
  import TactileThemeToggle from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/tactile-theme-toggle.svelte';
  import MoonThemeToggle from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/moon-theme-toggle.svelte';
  import ThemeSwitcher from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/theme-switcher.svelte';
  import ThemeDisclosure from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/theme-disclosure.svelte';
  import ColorThemeDisclosure from '../../../packages/ui-theme-registry/src/templates/svelte/ui-sdk/color-theme-disclosure.svelte';
  import { componentDocs, componentExamples, exampleTransition, starPoints } from '@/lib/component-docs';
  import {
    readPreviewMessage,
    type PreviewMessage,
    type PreviewState,
  } from '../lib/preview-protocol';

  let {
    post,
    params,
    options,
  }: {
    post: (message: PreviewMessage) => void;
    params: Record<string, string>;
    options: UIThemeOptions;
  } = $props();

  provideUITheme(() => options);

  const ui = useUITheme();

  const controls = {
    'theme-toggle': ThemeToggle,
    'theme-selector': ThemeSelector,
    'color-theme-selector': ColorThemeSelector,
    'icon-theme-toggle': IconThemeToggle,
    'tactile-theme-toggle': TactileThemeToggle,
    'moon-theme-toggle': MoonThemeToggle,
    'theme-switcher': ThemeSwitcher,
    'theme-disclosure': ThemeDisclosure,
    'color-theme-disclosure': ColorThemeDisclosure,
  };

  const doc = $derived(
    componentDocs.find((item) => item.name === params.component)
  );

  const Control = $derived(doc ? controls[doc.name] : undefined);

  const example = $derived(
    doc
      ? componentExamples(doc).find((item) => item.id === params.example)
      : undefined
  );

  const transition = $derived(exampleTransition(example));

  const borderStyle = $derived(example?.borderStyle ?? 'solid');

  const display = $derived(example?.display ?? 'text');

  function controlProps(): Record<string, unknown> {
    switch (doc?.name) {
      case 'theme-toggle':
      case 'theme-selector':
        return { ...transition, borderStyle, display };
      case 'color-theme-selector':
      case 'theme-switcher':
        return { ...transition, borderStyle };
      case 'theme-disclosure':
        return { ...transition, display, direction: example?.direction };
      case 'color-theme-disclosure':
        return { ...transition, direction: example?.direction };
      case 'icon-theme-toggle':
        return { ...transition, borderStyle, effect: example?.effect };
      case 'moon-theme-toggle':
        return {
          ...transition,
          variant: example?.variant,
          children:
            example?.content === 'star'
              ? star
              : example?.content === 'letter'
                ? letter
                : undefined,
        };
      default:
        return transition;
    }
  }

  const centered = $derived(
    [
      'theme-toggle',
      'icon-theme-toggle',
      'tactile-theme-toggle',
      'moon-theme-toggle',
      'theme-switcher',
    ].includes(doc?.name ?? '')
  );

  // selectors open a popup inside the frame, so they reserve room for it
  const reserved = $derived(
    doc?.category === 'disclosures'
      ? `flex h-96 flex-col ${example?.direction === 'up' ? 'justify-end' : 'justify-start'}`
      : doc?.category === 'selectors'
        ? 'h-64'
        : ''
  );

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

  let root = $state<HTMLElement>();

  let observer: ResizeObserver | undefined;

  let latest: PreviewState | undefined;

  let waiting: MutationObserver | undefined;

  const attribute = 'data-ui-theme-transition';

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

  onMount(() => {
    window.addEventListener('message', onMessage);

    observer = new ResizeObserver(() => {
      if (root)
        post({
          type: 'uitheme-preview:height',
          height: Math.ceil(root.getBoundingClientRect().height),
        });
    });

    if (root) observer.observe(root);
    post({ type: 'uitheme-preview:ready' });
  });

  onDestroy(() => {
    window.removeEventListener('message', onMessage);
    observer?.disconnect();
    waiting?.disconnect();
  });
</script>

{#snippet star()}
  <svg viewBox="0 0 24 24" fill="currentColor">
    <polygon points={starPoints} />
  </svg>
{/snippet}

{#snippet letter()}A{/snippet}

<div
  bind:this={root}
  class="flex min-h-30 flex-col gap-4"
  style="padding: var(--preview-padding, 1rem)"
>
  <div class="flex flex-1 items-center justify-center">
    {#if Control}
      <div
        role="region"
        aria-label={`${example?.title ?? 'Default preview'} (UI SDK)`}
        class="mx-auto flex w-full max-w-lg items-center justify-center"
      >
        <div class={`w-full max-w-sm ${reserved}`}>
          {#if centered}
            <div class="flex justify-center">
              <Control {...controlProps()} />
            </div>
          {:else}
            <Control {...controlProps()} />
          {/if}
        </div>
      </div>
    {/if}
  </div>
  <div
    aria-hidden="true"
    data-testid="theme-swatches"
    class="flex shrink-0 items-center justify-center gap-1.5"
  >
    {#each swatches as swatch (swatch)}
      <span
        data-swatch={swatch.slice(3)}
        class={`size-3.5 rounded-full border border-border ${swatch}`}
      ></span>
    {/each}
  </div>
</div>
