import type { ReactNode } from 'react';
import { native } from './native';
import type { Uniforms } from './native';

interface Image {
  screen: string;
  dispose: () => void;
}

function Group({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

export { Group as Canvas, Group as Fill };

export const Skia = {
  RuntimeEffect: { Make: (source: string) => ({ source }) },
};

export function Shader({
  uniforms,
  children,
}: {
  uniforms: Uniforms;
  children: ReactNode;
}) {
  return <div data-overlay={JSON.stringify(uniforms)}>{children}</div>;
}

export function ImageShader({ image }: { image: Image }) {
  return <i>{image.screen}</i>;
}

function capture(): Image {
  const screen = document.querySelector('[data-screen]')?.textContent ?? '';
  const record = { screen, released: false };
  native.captures.push(record);

  return {
    screen,
    dispose: () => {
      record.released = true;
    },
  };
}

export async function makeImageFromView() {
  await native.beforeCapture?.();

  return { ...capture(), makeNonTextureImage: capture };
}
