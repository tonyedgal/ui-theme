import { Component, computed, input, signal } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { injectUITheme, type TransitionOptions } from '@ui-theme/angular';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';

const layer =
  'col-start-1 row-start-1 inline-flex size-4 items-center justify-center motion-reduce:!transform-none motion-reduce:!translate-x-0 motion-reduce:!rotate-0 motion-reduce:!scale-100 motion-reduce:!blur-none';

@Component({
  selector: 'icon-theme-toggle',
  imports: [ThemeToggle, LucideMoon, LucideSun],
  template: `
    <theme-toggle
      [animationType]="animationType()"
      [duration]="duration()"
      [slideDirection]="slideDirection()"
      [disabled]="disabled()"
      [borderStyle]="borderStyle()"
      [label]="ariaLabel()"
      [classes]="toggleClasses()"
      (keydown)="keyboard.set(true)"
      (pointerdown)="keyboard.set(false)"
    >
      <span
        aria-hidden="true"
        [attr.data-effect]="effect()"
        class="grid size-4 overflow-hidden"
      >
        <span [class]="layerClass('sun')"
          ><svg lucideSun class="size-4"></svg
        ></span>
        <span [class]="layerClass('moon')"
          ><svg lucideMoon class="size-4"></svg
        ></span>
      </span>
    </theme-toggle>
  `,
})
export class IconThemeToggle {
  readonly animationType = input<TransitionOptions['animationType']>();
  readonly duration = input<TransitionOptions['duration']>();
  readonly slideDirection = input<TransitionOptions['slideDirection']>();
  readonly effect = input<'rotate' | 'slide' | 'blur'>('rotate');
  readonly label = input<string>();
  readonly disabled = input(false);
  readonly borderStyle = input<'solid' | 'shadow'>('solid');
  readonly classes = input<Partial<Record<'root' | 'trigger', string>>>({});

  protected readonly theme = injectUITheme();
  protected readonly keyboard = signal(false);

  protected readonly ariaLabel = computed(
    () =>
      this.label() ??
      `Switch to ${this.theme.resolvedTheme() === 'dark' ? 'light' : 'dark'} theme`
  );

  protected readonly toggleClasses = computed(() => ({
    ...this.classes(),
    trigger: cn(
      'w-10 px-0 active:scale-[0.96] motion-reduce:active:scale-100',
      this.classes().trigger
    ),
  }));

  protected layerClass(side: 'sun' | 'moon') {
    const hidden =
      this.effect() === 'slide'
        ? side === 'sun'
          ? '-translate-x-2'
          : 'translate-x-2'
        : this.effect() === 'blur'
          ? 'scale-75 blur-[4px]'
          : side === 'sun'
            ? '-rotate-90 scale-75'
            : 'rotate-90 scale-75';

    const visible =
      (this.theme.resolvedTheme() === 'dark') === (side === 'moon');

    return cn(
      layer,
      this.keyboard()
        ? 'transition-none motion-reduce:transition-none'
        : 'transition-[transform,translate,rotate,scale,opacity,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:duration-100',
      visible ? 'opacity-100' : ['opacity-0', hidden]
    );
  }
}
