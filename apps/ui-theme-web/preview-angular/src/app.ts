import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  afterNextRender,
  inject,
} from '@angular/core';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { ColorThemeDisclosure } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/color-theme-disclosure';
import { ColorThemeSelector } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/color-theme-selector';
import { IconThemeToggle } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/icon-theme-toggle';
import { TactileThemeToggle } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/tactile-theme-toggle';
import { MoonThemeToggle } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/moon-theme-toggle';
import { ThemeDisclosure } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/theme-disclosure';
import { ThemeSelector } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/theme-selector';
import { ThemeSwitcher } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/theme-switcher';
import { ThemeToggle } from '../../../../packages/ui-theme-registry/src/templates/angular/ui-sdk/theme-toggle';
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
} from '../../lib/preview-protocol';

export const PREVIEW = new InjectionToken<{
  post: (message: PreviewMessage) => void;
  params: Record<string, string>;
}>('preview');

const attribute = 'data-ui-theme-transition';

@Component({
  selector: 'app-root',
  imports: [
    ColorThemeDisclosure,
    ColorThemeSelector,
    IconThemeToggle,
    TactileThemeToggle,
    MoonThemeToggle,
    ThemeDisclosure,
    ThemeSelector,
    ThemeSwitcher,
    ThemeToggle,
  ],
  template: `
    <div
      #root
      class="flex min-h-30 flex-col gap-4"
      style="padding: var(--preview-padding, 1rem)"
    >
      <div class="flex flex-1 items-center justify-center">
        @if (doc) {
          <div
            role="region"
            [attr.aria-label]="
              (example?.title ?? 'Default preview') + ' (UI SDK)'
            "
            class="mx-auto flex w-full max-w-lg items-center justify-center"
          >
            <div [class]="'w-full max-w-sm ' + reserved">
              <div [class]="centered ? 'flex justify-center' : ''">
                @switch (doc.name) {
                  @case ('theme-toggle') {
                    <theme-toggle
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [borderStyle]="borderStyle"
                      [display]="display"
                    />
                  }
                  @case ('theme-selector') {
                    <theme-selector
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [borderStyle]="borderStyle"
                      [display]="display"
                    />
                  }
                  @case ('color-theme-selector') {
                    <color-theme-selector
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [borderStyle]="borderStyle"
                    />
                  }
                  @case ('theme-switcher') {
                    <theme-switcher
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [borderStyle]="borderStyle"
                    />
                  }
                  @case ('theme-disclosure') {
                    <theme-disclosure
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [display]="display"
                      [direction]="example?.direction ?? 'down'"
                    />
                  }
                  @case ('color-theme-disclosure') {
                    <color-theme-disclosure
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [direction]="example?.direction ?? 'down'"
                    />
                  }
                  @case ('icon-theme-toggle') {
                    <icon-theme-toggle
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                      [borderStyle]="borderStyle"
                      [effect]="example?.effect ?? 'rotate'"
                    />
                  }
                  @case ('tactile-theme-toggle') {
                    <tactile-theme-toggle
                      [animationType]="transition.animationType"
                      [duration]="transition.duration"
                      [slideDirection]="transition.slideDirection"
                    />
                  }
                  @case ('moon-theme-toggle') {
                    @switch (example?.content) {
                      @case ('star') {
                        <moon-theme-toggle variant="icon">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <polygon [attr.points]="starPoints" />
                          </svg>
                        </moon-theme-toggle>
                      }
                      @case ('letter') {
                        <moon-theme-toggle variant="icon">A</moon-theme-toggle>
                      }
                      @default {
                        <moon-theme-toggle
                          [variant]="example?.variant ?? 'dot'"
                          [animationType]="transition.animationType"
                          [duration]="transition.duration"
                          [slideDirection]="transition.slideDirection"
                        />
                      }
                    }
                  }
                }
              </div>
            </div>
          </div>
        }
      </div>
      <div
        aria-hidden="true"
        data-testid="theme-swatches"
        class="flex shrink-0 items-center justify-center gap-1.5"
      >
        @for (swatch of swatches; track swatch) {
          <span
            [attr.data-swatch]="swatch.slice(3)"
            [class]="'size-3.5 rounded-full border border-border ' + swatch"
          ></span>
        }
      </div>
    </div>
  `,
})
export class App {
  private readonly preview = inject(PREVIEW);
  private readonly ui = injectUITheme();
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private latest: PreviewState | undefined;
  private waiting: MutationObserver | undefined;

  protected readonly doc = componentDocs.find(
    (item) => item.name === this.preview.params['component']
  );

  protected readonly example = this.doc
    ? componentExamples(this.doc).find(
        (item) => item.id === this.preview.params['example']
      )
    : undefined;

  protected readonly transition: TransitionOptions = exampleTransition(
    this.example
  );

  protected readonly starPoints = starPoints;
  protected readonly borderStyle = this.example?.borderStyle ?? 'solid';
  protected readonly display = this.example?.display ?? 'text';

  protected readonly centered = [
    'theme-toggle',
    'icon-theme-toggle',
    'tactile-theme-toggle',
    'moon-theme-toggle',
    'theme-switcher',
  ].includes(this.doc?.name ?? '');

  // selectors open a popup inside the frame, so they reserve room for it
  protected readonly reserved =
    this.doc?.category === 'disclosures'
      ? `flex h-96 flex-col ${this.example?.direction === 'up' ? 'justify-end' : 'justify-start'}`
      : this.doc?.category === 'selectors'
        ? 'h-64'
        : '';

  // decorative: one dot per theme token, painted by the active palette
  protected readonly swatches = [
    'bg-background',
    'bg-foreground',
    'bg-primary',
    'bg-secondary',
    'bg-accent',
    'bg-muted',
    'bg-border',
  ];

  constructor() {
    const onMessage = (event: MessageEvent) => this.receive(event);

    afterNextRender(() => {
      window.addEventListener('message', onMessage);

      const root = this.host.firstElementChild;

      const observer = new ResizeObserver(() => {
        if (root)
          this.preview.post({
            type: 'uitheme-preview:height',
            height: Math.ceil(root.getBoundingClientRect().height),
          });
      });

      if (root) observer.observe(root);
      this.preview.post({ type: 'uitheme-preview:ready' });

      this.destroy.onDestroy(() => {
        window.removeEventListener('message', onMessage);
        observer.disconnect();
        this.waiting?.disconnect();
      });
    });
  }

  private readonly destroy = inject(DestroyRef);

  private apply() {
    if (!this.latest) return;
    const { theme, colorTheme } = this.latest;
    this.latest = undefined;

    if (theme !== this.ui.theme()) this.ui.setTheme(theme);

    if (colorTheme !== this.ui.colorTheme()) this.ui.setColorTheme(colorTheme);
  }

  private receive(event: MessageEvent) {
    if (event.origin !== location.origin || event.source !== window.parent)
      return;
    const message = readPreviewMessage(event.data);

    if (message?.type !== 'uitheme-preview:state') return;

    this.latest = message;

    // a running transition owns the theme; apply the last state once it ends
    if (document.documentElement.hasAttribute(attribute)) {
      if (this.waiting) return;
      this.waiting = new MutationObserver(() => {
        if (document.documentElement.hasAttribute(attribute)) return;
        this.waiting?.disconnect();
        this.waiting = undefined;
        this.apply();
      });
      this.waiting.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [attribute],
      });

      return;
    }

    this.apply();
  }
}
