import 'server-only';
import type { Root } from 'fumadocs-core/page-tree';
import { componentContent } from 'fumadocs-mdx:collections/server';
import { legacySource, source } from './source';
import { componentGroups, componentDocUrl } from './component-docs';

// the general pages: Get started with the migration pages, then Guides
function generalSections(tree: Root, catalog?: Root['children'][number]) {
  const guides = tree.children.find(
    (node) => node.type === 'folder' && node.name === 'Guides'
  );

  const migration = tree.children.find(
    (node) => node.type === 'folder' && node.name === 'Migration'
  );

  return [
    {
      type: 'folder' as const,
      name: 'Get started',
      children: [
        ...tree.children.filter(
          (node) => node !== catalog && node !== guides && node !== migration
        ),
        ...(migration?.type === 'folder'
          ? [
              {
                ...migration,
                index: undefined,
                children: [
                  ...(migration.index ? [migration.index] : []),
                  ...migration.children,
                ],
              },
            ]
          : []),
      ],
    },
    ...(guides ? [guides] : []),
  ];
}

const tree = source.getPageTree();

const catalog = tree.children.find(
  (node) => node.type === 'page' && node.url === '/docs/components'
);

export const docsTree: Root = {
  ...tree,
  children: [
    ...generalSections(tree, catalog),
    {
      type: 'folder',
      name: 'Components',
      children: [
        ...(catalog ? [{ ...catalog, name: 'All Components' }] : []),
        ...componentGroups.map((group) => ({
          type: 'folder' as const,
          name: group.title,
          children: group.components.map((doc) => {
            const content = componentContent.find(
              (entry) => entry.info.path === `${doc.name}.mdx`
            );

            if (!content)
              throw new Error(`Missing MDX documentation for ${doc.name}.`);

            return {
              type: 'page' as const,
              name: content.title,
              description: content.description,
              url: componentDocUrl('base-ui', doc.name),
            };
          }),
        })),
      ],
    },
  ],
};

const legacyTree = legacySource.getPageTree();

// the 2.3 docs have no component pages. the component pages show the latest controls.
export const legacyDocsTree: Root = {
  ...legacyTree,
  children: generalSections(legacyTree),
};

// every docs url of each version, for the version selector
export const docsVersionPages = {
  latest: source.getPages().map((page) => page.url),
  '2.3': legacySource.getPages().map((page) => page.url),
};
