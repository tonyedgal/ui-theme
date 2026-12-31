import {
  baseVariants,
  findBase,
  registryFrameworks,
  type Base,
  type RegistryFramework,
} from '../../../packages/ui-theme-cli/src/bases';
import { frameworkDocs, frameworkFor } from './component-frameworks';

export interface ComponentBaseEntry {
  /** The URL segment. It is the base id when the base has one framework. */
  name: string;
  base: Base;
  framework: RegistryFramework;
  title: string;
  /** A short base name for tight labels. */
  label: string;
  /** True when a shadcn style selects this base and framework. */
  shadcn: boolean;
  /** A framework version the app must meet, from the base manifest. */
  requires?: { package: string; range: string };
  /** A cascade layer the app stylesheet must declare, from the base manifest. */
  cssLayer?: string;
}

// One page set per base and framework pair, from the base manifest. Frameworks
// follow the registry order; the manifest order holds inside each framework.
export const componentBases: ComponentBaseEntry[] = registryFrameworks
  .filter((framework) => frameworkDocs[framework])
  .flatMap((framework) =>
    baseVariants().filter((variant) => variant.framework === framework)
  )
  .map(({ framework, base, support }) => {
    const definition = findBase(base)!;

    const shared = Object.keys(definition.frameworks).length > 1;

    return {
      name: shared ? `${base}-${framework}` : base,
      base,
      framework,
      title: frameworkFor(framework).title(definition),
      label: definition.shortName,
      shadcn: Boolean(support.shadcn),
      requires: support.requires && {
        package: support.requires.package,
        range: support.requires.range,
      },
      cssLayer: support.css?.layer,
    };
  });

export function componentBase(name: ComponentBase): ComponentBaseEntry {
  const entry = componentBases.find((item) => item.name === name);

  if (!entry) throw new Error(`Unknown component base: ${name}`);

  return entry;
}

const syntax = (base: ComponentBase) =>
  frameworkFor(componentBase(base).framework);

export const componentCategories = [
  {
    name: 'toggles',
    title: 'Toggles',
    description: 'Switch between light and dark.',
  },
  {
    name: 'switchers',
    title: 'Switchers',
    description: 'Keep system, light, and dark choices visible.',
  },
  {
    name: 'selectors',
    title: 'Selectors',
    description: 'Open a menu to choose an appearance or color palette.',
  },
  {
    name: 'disclosures',
    title: 'Disclosures',
    description: 'Expand theme choices within the page layout.',
  },
] as const;

export const componentDocs = [
  {
    name: 'theme-toggle',
    category: 'toggles',
    title: 'Theme Toggle',
    exportName: 'ThemeToggle',
    description: 'Switch between light and dark with an animated transition.',
  },
  {
    name: 'icon-theme-toggle',
    category: 'toggles',
    title: 'Icon Theme Toggle',
    exportName: 'IconThemeToggle',
    description:
      'Animate between sun and moon icons while changing the UI theme.',
  },
  {
    name: 'tactile-theme-toggle',
    category: 'toggles',
    title: 'Tactile Theme Toggle',
    exportName: 'TactileThemeToggle',
    description:
      'Switch between light and dark with a tactile switch that shows a sun or moon icon.',
  },
  {
    name: 'moon-theme-toggle',
    category: 'toggles',
    title: 'Moon Theme Toggle',
    exportName: 'MoonThemeToggle',
    description:
      'Switch between light and dark with a dot or an icon that fills like a moon phase.',
  },
  {
    name: 'theme-switcher',
    category: 'switchers',
    title: 'Theme Switcher',
    exportName: 'ThemeSwitcher',
    description:
      'Choose system, light, or dark with a moving selection surface.',
  },
  {
    name: 'theme-selector',
    category: 'selectors',
    title: 'Theme Selector',
    exportName: 'ThemeSelector',
    description: 'Choose light, dark, or the system appearance.',
  },
  {
    name: 'color-theme-selector',
    category: 'selectors',
    title: 'Color Theme Selector',
    exportName: 'ColorThemeSelector',
    description: 'Choose a color palette without changing the appearance.',
  },
  {
    name: 'theme-disclosure',
    category: 'disclosures',
    title: 'Theme Disclosure',
    exportName: 'ThemeDisclosure',
    description: 'Expand light, dark, and system choices inside a muted frame.',
  },
  {
    name: 'color-theme-disclosure',
    category: 'disclosures',
    title: 'Color Theme Disclosure',
    exportName: 'ColorThemeDisclosure',
    description: 'Expand color palette choices within the page layout.',
  },
] as const;

export const componentGroups = componentCategories.map((category) => ({
  ...category,
  components: componentDocs.filter((doc) => doc.category === category.name),
}));

export type ComponentBase = string;

export type ComponentDoc = Omit<
  (typeof componentDocs)[number],
  'title' | 'description'
> & {
  title: string;
  description: string;
};

export interface ComponentSource {
  tailwind: number;
  language: string;
  dependencies: string[];
  files: { path: string; content: string; html?: string; type: string }[];
}

export function componentDocUrl(base: ComponentBase, component: string) {
  return `/docs/components/${base}/${component}`;
}

export function componentImageUrl(base: ComponentBase, component: string) {
  return `/og/components/${base}/${component}/image.png`;
}

function frameworkName(base: ComponentBaseEntry) {
  return frameworkFor(base.framework).label;
}

export function componentPageTitle(base: ComponentBaseEntry, title: string) {
  return `${title} for ${frameworkName(base)} (${findBase(base.base)!.displayName})`;
}

export function componentPageDescription(
  base: ComponentBaseEntry,
  description: string
) {
  const installers = base.shadcn
    ? '@ui-theme/cli or the shadcn CLI'
    : '@ui-theme/cli';

  return `${description} Install the ${findBase(base.base)!.displayName} source for ${frameworkName(base)} with ${installers}.`;
}

export interface ComponentExample {
  id: string;
  title: string;
  description: string;
  display?: 'text' | 'icon-text';
  borderStyle?: 'solid' | 'shadow';
  effect?: 'rotate' | 'slide' | 'blur';
  animationType?: 'slide' | 'circle';
  duration?: number;
  slideDirection?: 'right';
  direction?: 'up' | 'down';
  variant?: 'icon';
  content?: 'star' | 'letter';
}

export const starPoints =
  '12 2 15.1 8.6 22 9.5 17 14.4 18.3 21.5 12 18 5.7 21.5 7 14.4 2 9.5 8.9 8.6';

const contentSource = {
  star: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="${starPoints}" /></svg>`,
  letter: 'A',
};

export function componentExamples(doc: ComponentDoc): ComponentExample[] {
  const examples: ComponentExample[] = [];

  if (doc.name === 'moon-theme-toggle')
    examples.push(
      {
        id: 'sun-and-moon',
        title: 'Sun and moon',
        description:
          'Replace the dot with a sun in light mode and a moon in dark mode.',
        variant: 'icon',
      },
      {
        id: 'your-own-icon',
        title: 'Your own icon',
        description:
          'Put an icon or a logo inside the control. It replaces the sun and the moon.',
        variant: 'icon',
        content: 'star',
      },
      {
        id: 'letter',
        title: 'Letter',
        description: 'Text works too. Use one or two characters.',
        variant: 'icon',
        content: 'letter',
      }
    );

  examples.push(
    doc.name === 'moon-theme-toggle'
      ? {
          id: 'theme-transition',
          title: 'Theme transition',
          description:
            'A slower circle declared on this control. Duration is 1800 milliseconds. Other controls keep their own settings.',
          animationType: 'circle',
          duration: 1800,
        }
      : {
          id: 'theme-transition',
          title: 'Theme transition',
          description:
            'A slide transition declared on this control. Duration is 500 milliseconds. Other controls keep their own settings.',
          animationType: 'slide',
          duration: 500,
          slideDirection: 'right',
        }
  );

  if (doc.category === 'disclosures')
    examples.push({
      id: 'opens-upward',
      title: 'Opens upward',
      description:
        'Place the choices above the trigger and the label below it. Reserved space keeps the preview and trigger in place.',
      direction: 'up',
    });

  if (
    doc.category !== 'disclosures' &&
    doc.name !== 'tactile-theme-toggle' &&
    doc.name !== 'moon-theme-toggle'
  )
    examples.push({
      id: 'shadow-borders',
      title: 'Shadow borders',
      description:
        'Use a prominent ambient shadow and inset edge in place of a solid border.',
      borderStyle: 'shadow',
    });

  if (
    doc.name === 'theme-toggle' ||
    doc.name === 'theme-selector' ||
    doc.name === 'theme-disclosure'
  )
    examples.push({
      id: 'icon-with-text',
      title: 'Icon with text',
      description: 'Show an icon beside the theme label.',
      display: 'icon-text',
    });

  if (doc.name === 'icon-theme-toggle')
    examples.push(
      {
        id: 'slide-icons',
        title: 'Slide icons',
        description:
          'Sun and moon exchange places with a short sideways movement.',
        effect: 'slide',
      },
      {
        id: 'blur-icons',
        title: 'Blur icons',
        description: 'A brief blur and crossfade joins the two states.',
        effect: 'blur',
      }
    );

  return examples;
}

export function exampleTransition(example?: ComponentExample) {
  if (example?.animationType === 'circle')
    return { animationType: 'circle' as const, duration: example.duration };

  if (example?.animationType === 'slide')
    return {
      animationType: 'slide' as const,
      duration: example.duration,
      slideDirection: example.slideDirection,
    };

  return {};
}

export function componentUsage(
  doc: ComponentDoc,
  base: ComponentBase,
  example?: ComponentExample
) {
  let source = defaultComponentUsage(
    doc,
    base,
    Boolean(example?.animationType)
  );

  const attributes: string[] = [];
  const framework = syntax(base);

  if (example?.borderStyle)
    attributes.push(framework.attribute('borderStyle', example.borderStyle));

  if (example?.display)
    attributes.push(framework.attribute('display', example.display));

  if (example?.direction)
    attributes.push(framework.attribute('direction', example.direction));

  if (example?.effect)
    attributes.push(framework.attribute('effect', example.effect));

  if (example?.variant)
    attributes.push(framework.attribute('variant', example.variant));

  if (example?.animationType) {
    if (example.slideDirection)
      attributes.push(
        framework.attribute('slideDirection', example.slideDirection)
      );
    attributes.push(framework.animationType(example.animationType));
    attributes.push(framework.binding('duration', String(example.duration)));
  }

  const tag = framework.tagName(doc);

  if (attributes.length)
    source = source.replace(`<${tag}`, `<${tag} ${attributes.join(' ')}`);

  if (example?.content) {
    const content = contentSource[example.content];
    source = source.replace(
      new RegExp(`( *)(.*)(<${tag}[^\\n]*?) />`),
      (_, space: string, before: string, open: string) =>
        `${space}${before}${open}>\n${space}  ${content}\n${space}</${tag}>`
    );
  }

  if (doc.category === 'disclosures') {
    const indent = framework.indent;
    source = source.replace(
      new RegExp(`${indent}(<${doc.exportName}[^\\n]* />)`),
      `${indent}<div ${framework.classProp}="flex h-96 flex-col ${example?.direction === 'up' ? 'justify-end' : 'justify-start'}">\n${indent}  $1\n${indent}</div>`
    );
  }

  return source;
}

function defaultComponentUsage(
  doc: ComponentDoc,
  base: ComponentBase,
  animation: boolean
) {
  return syntax(base).usage(doc, {
    animation,
    colorThemes: doc.name.startsWith('color-theme-')
      ? ['default', 'caffeine']
      : undefined,
  });
}
