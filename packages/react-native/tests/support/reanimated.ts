import { useState } from 'react';
import { native } from './native';

export const Easing = { bezier: () => 'ease-out' };

export const cubicBezier = () => 'ease-out';

export const cancelAnimation = () => {};

export const useDerivedValue = <T>(read: () => T) => read();

export function useSharedValue(value: number) {
  const [shared] = useState({ get: () => value, set: () => {} });

  return shared;
}

export function withTiming(
  _value: number,
  _options: { duration: number },
  done: (completed: boolean) => void
) {
  native.animations.push(() => done(true));
}
