import {
  frameworkLabels,
  type BaseDefinition,
  type RegistryFramework,
} from '../../../packages/ui-theme-cli/src/bases';
import { vuePreviewNote } from './vue-preview-protocol';

export interface FrameworkDocs {
  label: string;
  // the mdx wrapper, such as <RegistryVue>, that shows content for this framework.
  tag: string;
  title: (base: Pick<BaseDefinition, 'displayName' | 'shortName'>) => string;
  codeLanguage: (language: string) => string;
  exampleFile: (language: string) => string;
  classProp: string;
  openChange: { name: string; type: string };
  attribute: (name: string, value: string) => string;
  binding: (name: string, expression: string) => string;
  indent: string;
  usage: (
    control: { name: string; exportName: string },
    props: string
  ) => string;
  // frame previews render in an isolated iframe instead of the site react tree.
  preview: 'live' | 'frame';
  previewNote?: string;
}

const kebab = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

// undefined keeps a framework's component pages hidden until its docs exist.
export const frameworkDocs: Record<
  RegistryFramework,
  FrameworkDocs | undefined
> = {
  react: {
    label: frameworkLabels.react,
    tag: 'React',
    title: (base) => base.displayName,
    codeLanguage: (language) => (language === 'js' ? 'jsx' : 'tsx'),
    exampleFile: (language) =>
      language === 'js' ? 'example.jsx' : 'example.tsx',
    classProp: 'className',
    openChange: { name: 'onOpenChange', type: '(open: boolean) => void' },
    attribute: (name, value) => `${name}="${value}"`,
    binding: (name, expression) => `${name}={${expression}}`,
    indent: '      ',
    usage: (control, props) =>
      `'use client';\n\nimport { UIThemeProvider } from '@ui-theme/react';\nimport { ${control.exportName} } from '@/components/ui/${control.name}';\n\nexport function Example() {\n  return (\n    <UIThemeProvider${props}>\n      <${control.exportName} />\n    </UIThemeProvider>\n  );\n}`,
    preview: 'live',
  },
  vue: {
    label: frameworkLabels.vue,
    tag: 'Vue',
    title: (base) => `${frameworkLabels.vue} / ${base.shortName}`,
    codeLanguage: () => 'vue',
    exampleFile: () => 'example.vue',
    classProp: 'class',
    openChange: { name: 'update:open', type: 'event' },
    attribute: (name, value) => `${kebab(name)}="${value}"`,
    binding: (name, expression) => `:${kebab(name)}="${expression}"`,
    indent: '    ',
    usage: (control, props) =>
      `<script setup lang="ts">\nimport { UIThemeProvider } from '@ui-theme/vue';\nimport ${control.exportName} from '@/components/ui/${control.name}.vue';\n</script>\n\n<template>\n  <UIThemeProvider${props}>\n    <${control.exportName} />\n  </UIThemeProvider>\n</template>`,
    preview: 'frame',
    previewNote: vuePreviewNote,
  },
  svelte: undefined,
};

export function frameworkFor(framework: RegistryFramework): FrameworkDocs {
  const docs = frameworkDocs[framework];

  if (!docs) throw new Error(`No component docs for ${framework}.`);

  return docs;
}
