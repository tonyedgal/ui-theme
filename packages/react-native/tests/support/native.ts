export interface Capture {
  screen: string;
  released: boolean;
}

export interface Uniforms {
  origin: number[];
  mode: number;
  radius: number;
}

interface NativeState {
  captures: Capture[];
  beforeCapture?: () => Promise<void>;
  resize?: (width: number, height: number) => void;
  animations: (() => void)[];
}

export const native: NativeState = { captures: [], animations: [] };

export function resetNative() {
  native.captures = [];
  native.beforeCapture = undefined;
  native.animations = [];
}
