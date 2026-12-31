import {
  frameworkLabels,
  type BaseDefinition,
  type RegistryFramework,
} from '../../../packages/ui-theme-cli/src/bases';
import { framePreviewNote } from './preview-protocol';

interface FrameworkSyntax {
  label: string;
  // the mdx wrapper, such as <RegistryVue>, that shows content for this framework.
  tag: string;
  title: (base: Pick<BaseDefinition, 'displayName' | 'shortName'>) => string;
  codeLanguage: (language: string) => string;
  exampleFile: (language: string) => string;
  classProp: string;
  openChange: { name: string; type: string };
  content: { name: string; type: string };
  tagName: (control: { name: string; exportName: string }) => string;
  attribute: (name: string, value: string) => string;
  animationType: (value: string) => string;
  binding: (name: string, expression: string) => string;
  indent: string;
  usage: (
    control: { name: string; exportName: string },
    setup: { animation: boolean; colorThemes?: readonly string[] }
  ) => string;
}

// frame previews render the app built from preview-<previewApp> in an iframe.
type PreviewMode =
  | { preview: 'live'; previewNote?: undefined }
  | { preview: 'frame'; previewApp: string; previewNote: string };

export type FrameworkDocs = FrameworkSyntax & PreviewMode;

const list = (values: readonly string[]) =>
  `[${values.map((value) => `'${value}'`).join(', ')}]`;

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
    content: { name: 'children', type: 'ReactNode' },
    tagName: (control) => control.exportName,
    attribute: (name, value) => `${name}="${value}"`,
    binding: (name, expression) => `${name}={${expression}}`,
    animationType: (value) =>
      `animationType={ThemeAnimationType.${value.toUpperCase()}}`,
    indent: '      ',
    usage: (control, setup) =>
      `'use client';\n\nimport { UIThemeProvider${setup.animation ? ', ThemeAnimationType' : ''} } from '@ui-theme/react';\nimport { ${control.exportName} } from '@/components/ui/${control.name}';\n\nexport function Example() {\n  return (\n    <UIThemeProvider${setup.colorThemes ? ` colorThemes={${list(setup.colorThemes)}}` : ''}>\n      <${control.exportName} />\n    </UIThemeProvider>\n  );\n}`,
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
    content: { name: 'default', type: 'slot' },
    tagName: (control) => control.exportName,
    attribute: (name, value) => `${kebab(name)}="${value}"`,
    binding: (name, expression) => `:${kebab(name)}="${expression}"`,
    animationType: (value) =>
      `:animation-type="ThemeAnimationType.${value.toUpperCase()}"`,
    indent: '    ',
    usage: (control, setup) =>
      `<script setup lang="ts">\nimport { UIThemeProvider${setup.animation ? ', ThemeAnimationType' : ''} } from '@ui-theme/vue';\nimport ${control.exportName} from '@/components/ui/${control.name}.vue';\n</script>\n\n<template>\n  <UIThemeProvider${setup.colorThemes ? ` :color-themes="${list(setup.colorThemes)}"` : ''}>\n    <${control.exportName} />\n  </UIThemeProvider>\n</template>`,
    preview: 'frame',
    previewApp: 'vue',
    previewNote: framePreviewNote,
  },
  svelte: {
    label: frameworkLabels.svelte,
    tag: 'Svelte',
    title: (base) => `${frameworkLabels.svelte} / ${base.shortName}`,
    codeLanguage: () => 'svelte',
    exampleFile: () => 'Example.svelte',
    classProp: 'class',
    openChange: { name: 'onOpenChange', type: '(open: boolean) => void' },
    content: { name: 'children', type: 'Snippet' },
    tagName: (control) => control.exportName,
    attribute: (name, value) => `${name}="${value}"`,
    binding: (name, expression) => `${name}={${expression}}`,
    animationType: (value) =>
      `animationType={ThemeAnimationType.${value.toUpperCase()}}`,
    indent: '',
    usage: (control, setup) =>
      `<script lang="ts">\n  import { provideUITheme${setup.animation ? ', ThemeAnimationType' : ''} } from '@ui-theme/svelte';\n  import ${control.exportName} from '$lib/components/ui/${control.name}.svelte';\n\n  provideUITheme(${setup.colorThemes ? `{ colorThemes: ${list(setup.colorThemes)} }` : ''});\n</script>\n\n<${control.exportName} />`,
    preview: 'frame',
    previewApp: 'svelte',
    previewNote: framePreviewNote,
  },
  solid: {
    label: frameworkLabels.solid,
    tag: 'Solid',
    title: (base) => `${frameworkLabels.solid} / ${base.shortName}`,
    codeLanguage: (language) => (language === 'js' ? 'jsx' : 'tsx'),
    exampleFile: (language) =>
      language === 'js' ? 'Example.jsx' : 'Example.tsx',
    classProp: 'class',
    openChange: { name: 'onOpenChange', type: '(open: boolean) => void' },
    content: { name: 'children', type: 'JSX.Element' },
    tagName: (control) => control.exportName,
    attribute: (name, value) => `${name}="${value}"`,
    binding: (name, expression) => `${name}={${expression}}`,
    animationType: (value) =>
      `animationType={ThemeAnimationType.${value.toUpperCase()}}`,
    indent: '    ',
    usage: (control, setup) =>
      `import { UIThemeProvider${setup.animation ? ', ThemeAnimationType' : ''} } from '@ui-theme/solid';\nimport { ${control.exportName} } from '@/components/ui/${control.name}';\n\nexport function Example() {\n  return (\n    <UIThemeProvider${setup.colorThemes ? ` colorThemes={${list(setup.colorThemes)}}` : ''}>\n      <${control.exportName} />\n    </UIThemeProvider>\n  );\n}`,
    preview: 'frame',
    previewApp: 'solid',
    previewNote: framePreviewNote,
  },
  angular: {
    label: frameworkLabels.angular,
    tag: 'Angular',
    title: (base) => `${frameworkLabels.angular} / ${base.shortName}`,
    codeLanguage: () => 'angular-ts',
    exampleFile: () => 'example.ts',
    classProp: 'class',
    openChange: { name: 'openChange', type: 'output<boolean>' },
    content: { name: 'ng-content', type: 'projected content' },
    tagName: (control) => control.name,
    attribute: (name, value) => `${name}="${value}"`,
    binding: (name, expression) => `[${name}]="${expression}"`,
    animationType: (value) => `animationType="${value}"`,
    indent: '    ',
    usage: (control, setup) =>
      `import { Component } from '@angular/core';\nimport { ${control.exportName} } from '@/components/ui/${control.name}';\n\n// app.config.ts: providers: [provideUITheme(${setup.colorThemes ? `{ colorThemes: ${list(setup.colorThemes)} }` : ''})]\n@Component({\n  selector: 'app-example',\n  imports: [${control.exportName}],\n  template: \`<${control.name} />\`,\n})\nexport class Example {}`,
    preview: 'frame',
    previewApp: 'angular',
    previewNote: framePreviewNote,
  },
};

export function frameworkFor(framework: RegistryFramework): FrameworkDocs {
  const docs = frameworkDocs[framework];

  if (!docs) throw new Error(`No component docs for ${framework}.`);

  return docs;
}
