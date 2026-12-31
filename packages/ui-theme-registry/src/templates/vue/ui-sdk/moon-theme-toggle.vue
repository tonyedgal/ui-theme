<script setup lang="ts">
import type { ThemeControlTransitionProps } from '@ui-theme/vue';
import { computed, ref } from 'vue';
import { useUITheme } from '@ui-theme/vue';
import { cn } from '@/lib/utils';
import { Toggle } from '@ui-sdk/vue/toggle';

const easing = 'cubic-bezier(0.5, 0.1, 0.25, 1)';

const props = withDefaults(
  defineProps<
    ThemeControlTransitionProps & {
      label?: string;
      disabled?: boolean;
      class?: string;
      classes?: Partial<Record<'root' | 'area' | 'dot' | 'shadow', string>>;
    }
  >(),
  {
    duration: 1000,
    slideDirection: undefined,
    class: undefined,
    classes: undefined,
    label: 'Dark theme',
  }
);

const theme = useUITheme(() => ({
  animationType: props.animationType,
  duration: props.duration,
  easing,
  slideDirection: props.slideDirection,
}));

const dot = ref<HTMLSpanElement | null>(null);

const area = ref<HTMLSpanElement | null>(null);

const phase = ref<HTMLSpanElement | null>(null);

const shadow = ref<HTMLSpanElement | null>(null);

const dark = computed(() => theme.resolvedTheme.value === 'dark');

const rootClass = computed(() =>
  cn(
    'relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground outline-none [-webkit-tap-highlight-color:transparent] before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    props.classes?.root,
    props.class
  )
);

const dotClass = computed(() =>
  cn(
    'size-2 rounded-full bg-current forced-colors:bg-[ButtonText]',
    props.classes?.dot
  )
);

const areaClass = computed(() =>
  cn(
    'invisible absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-background forced-colors:hidden',
    props.classes?.area
  )
);

const phaseClass = computed(() =>
  cn('relative size-2 rounded-full bg-current', props.classes?.dot)
);

const shadowClass = computed(() =>
  cn(
    'invisible absolute -inset-px rounded-full bg-background',
    props.classes?.shadow
  )
);

function readColors() {
  if (!dot.value || !area.value) return;

  for (const animation of area.value.getAnimations({ subtree: true }))
    animation.cancel();

  return {
    area: getComputedStyle(area.value).backgroundColor,
    dot: getComputedStyle(dot.value).backgroundColor,
  };
}

function animatePhase(previous: ReturnType<typeof readColors>) {
  if (
    !previous ||
    !dot.value ||
    !area.value ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;

  const closing: KeyframeAnimationOptions = {
    delay: props.duration,
    duration: props.duration * 0.4,
    easing,
    fill: 'backwards',
  };

  shadow.value?.animate(
    {
      visibility: ['visible', 'visible'],
      backgroundColor: [previous.area, previous.area],
      transform: ['translateX(0)', 'translateX(105%)'],
    },
    { duration: props.duration, easing: 'ease-in-out' }
  );
  phase.value?.animate(
    {
      backgroundColor: [previous.dot, previous.dot],
      transform: ['scale(1)', 'scale(0)'],
    },
    closing
  );
  area.value.animate(
    {
      visibility: ['visible', 'visible'],
      backgroundColor: [
        previous.area,
        getComputedStyle(dot.value).backgroundColor,
      ],
      transform: [
        'scale(1)',
        `scale(${dot.value.offsetWidth / area.value.offsetWidth})`,
      ],
    },
    closing
  );
}

function change(event: MouseEvent) {
  const previous = readColors();

  void theme
    .switchTheme(dark.value ? 'light' : 'dark', event)
    .then(() => animatePhase(previous));
}
</script>

<template>
  <Toggle
    :pressed="dark"
    :aria-label="label"
    :disabled="disabled || !theme.mounted.value"
    :class="rootClass"
    @click="change"
  >
    <span ref="dot" aria-hidden="true" :class="dotClass" />
    <span ref="area" aria-hidden="true" :class="areaClass">
      <span ref="phase" :class="phaseClass">
        <span ref="shadow" :class="shadowClass" />
      </span>
    </span>
  </Toggle>
</template>
