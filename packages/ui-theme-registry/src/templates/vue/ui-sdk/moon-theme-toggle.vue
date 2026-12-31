<script setup lang="ts">
import type { ThemeControlTransitionProps } from '@ui-theme/vue';
import { computed, ref } from 'vue';
import { useUITheme } from '@ui-theme/vue';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/vue/toggle';

const props = withDefaults(
  defineProps<
    ThemeControlTransitionProps & {
      label?: string;
      disabled?: boolean;
      class?: string;
      classes?: Partial<Record<'root' | 'dot' | 'shadow', string>>;
    }
  >(),
  {
    duration: undefined,
    slideDirection: undefined,
    class: undefined,
    classes: undefined,
    label: 'Dark theme',
  }
);

const theme = useUITheme(() => ({
  animationType: props.animationType,
  duration: props.duration,
  slideDirection: props.slideDirection,
}));

const shadow = ref<HTMLSpanElement | null>(null);

const dark = computed(() => theme.resolvedTheme.value === 'dark');

const rootClass = computed(() =>
  cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current bg-background text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    props.classes?.root,
    props.class
  )
);

const dotClass = computed(() =>
  cn(
    'relative size-2 overflow-hidden rounded-full bg-current forced-colors:bg-[ButtonText]',
    props.classes?.dot
  )
);

const shadowClass = computed(() =>
  cn(
    'invisible absolute inset-0 rounded-full bg-background',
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
    {
      duration: props.duration ?? 600,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
    }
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
    <span aria-hidden="true" :class="dotClass">
      <span ref="shadow" :class="shadowClass" />
    </span>
  </Toggle>
</template>
