import { useEffect, useImperativeHandle } from 'react';
import type { ReactNode, Ref } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { native } from './native';

export { AccessibilityInfo, Appearance, AppState } from 'react-native-web';

export { StyleSheet } from 'react-native-web';

export const Platform = { OS: 'ios' };

export const findNodeHandle = () => 1;

interface ViewHandle {
  measureInWindow: (
    done: (x: number, y: number, width: number, height: number) => void
  ) => void;
}

interface ViewProps {
  children?: ReactNode;
  onLayout?: (event: {
    nativeEvent: Pick<LayoutChangeEvent['nativeEvent'], 'layout'>;
  }) => void;
  ref?: Ref<ViewHandle>;
}

export function View({ children, onLayout, ref }: ViewProps) {
  useImperativeHandle(ref, () => ({
    measureInWindow: (done) =>
      children ? done(5, 15, 300, 400) : done(15, 35, 40, 60),
  }));

  useEffect(() => {
    if (!onLayout) return;

    native.resize = (width, height) =>
      onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
    native.resize(300, 400);
  }, [onLayout]);

  return <div>{children}</div>;
}
