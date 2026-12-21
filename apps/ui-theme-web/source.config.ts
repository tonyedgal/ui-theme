import { z } from 'zod';
import { remarkComponentSections } from './lib/remark-component-sections';
import { codeThemes } from './lib/code-themes';
import { rehypeTokenClasses } from './lib/rehype-token-classes';
import {
  applyMdxPreset,
  defineConfig,
  defineCollections,
  defineDocs,
  frontmatterSchema,
  metaSchema,
} from 'fumadocs-mdx/config';
import lastModified from 'fumadocs-mdx/plugins/last-modified';

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: frontmatterSchema.extend({ metaTitle: z.string().optional() }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

// the docs for uitheme-web 2.3 and uitheme-cli 1.4.0. they do not change.
export const legacyDocs = defineDocs({
  dir: 'content/versions/2.3/docs',
  docs: {
    schema: frontmatterSchema.extend({ metaTitle: z.string().optional() }),
  },
  meta: {
    schema: metaSchema,
  },
});

export const componentContent = defineCollections({
  type: 'doc',
  dir: 'content/components',
  schema: frontmatterSchema.extend({ description: z.string().min(1) }),
  postprocess: { includeProcessedMarkdown: true },
  mdxOptions: applyMdxPreset({
    remarkPlugins: [remarkComponentSections],
    rehypePlugins: [rehypeTokenClasses],
    rehypeCodeOptions: {
      themes: codeThemes,
      defaultColor: false,
    },
  }),
});

export default defineConfig({
  plugins: [lastModified()],
  mdxOptions: {
    rehypePlugins: [rehypeTokenClasses],
    rehypeCodeOptions: {
      themes: codeThemes,
      defaultColor: false,
    },
  },
});
