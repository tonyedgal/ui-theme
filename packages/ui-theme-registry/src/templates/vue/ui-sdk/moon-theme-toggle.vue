<script setup lang="ts">
import type { ThemeControlTransitionProps } from '@ui-theme/vue';
import { SunIcon, MoonIcon } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useUITheme } from '@ui-theme/vue';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/vue/toggle';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

const props = withDefaults(
  defineProps<
    ThemeControlTransitionProps & {
      label?: string;
      variant?: 'dot' | 'icon';
      disabled?: boolean;
      class?: string;
      classes?: Partial<
        Record<'root' | 'area' | 'dot' | 'icon' | 'shadow', string>
      >;
    }
  >(),
  {
    duration: 1000,
    slideDirection: undefined,
    class: undefined,
    classes: undefined,
    label: 'Dark theme',
    variant: 'dot',
  }
);

const theme = useUITheme(() => ({
  animationType: props.animationType,
  duration: props.duration,
  easing,
  slideDirection: props.slideDirection,
}));

const shadow = ref<HTMLSpanElement | null>(null);

const dark = computed(() => theme.resolvedTheme.value === 'dark');

const rootClass = computed(() =>
  cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    props.classes?.root,
    props.class
  )
);

const areaClass = computed(() =>
  cn(
    'absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-foreground text-background',
    props.classes?.area
  )
);

const contentClass = computed(() =>
  props.variant === 'icon'
    ? cn(
        'relative flex size-3.5 items-center justify-center text-[11px] leading-none font-semibold [&_svg]:size-3.5',
        props.classes?.icon
      )
    : cn(
        'relative size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
        props.classes?.dot
      )
);

const shadowClass = computed(() =>
  cn(
    'invisible absolute rounded-full bg-foreground',
    props.variant === 'icon' ? '-inset-[3px]' : '-inset-px',
    props.classes?.shadow
  )
);

function wax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  shadow.value?.animate(
    {
      visibility: ['visible', 'visible'],
      transform: ['translateX(0)', 'translateX(105%)'],
    },
    { duration: props.duration, easing: 'ease-in-out' }
  );
}
</script>

<template>
  <Toggle
    :pressed="dark"
    :aria-label="label"
    :disabled="disabled || !theme.mounted.value"
    :class="rootClass"
    @click="theme.switchTheme(dark ? 'light' : 'dark', $event).then(wax)"
  >
    <span aria-hidden="true" :class="areaClass">
      <span :class="contentClass">
        <slot v-if="variant === 'icon'">
          <MoonIcon v-if="dark" />
          <SunIcon v-else />
        </slot>
        <span ref="shadow" :class="shadowClass" />
      </span>
    </span>
  </Toggle>
</template>
