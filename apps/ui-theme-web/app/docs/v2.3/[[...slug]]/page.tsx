import Link from 'next/link';
import type { ComponentProps } from 'react';
import FumadocsLink from 'fumadocs-core/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsPage } from 'fumadocs-ui/layouts/docs/page';
import type { CardProps } from 'fumadocs-ui/components/card';
import { cn } from '@/lib/utils';
import { legacyDocsTree } from '@/lib/docs-tree';
import { getDocsNavigation, getDocsPagination } from '@/lib/docs-navigation';
import { legacyDocsHref } from '@/lib/docs-versions';
import { legacySource } from '@/lib/source';
import { getMDXComponents, MdxCard } from '@/mdx-components';
import { Prose } from '@/components/docs/prose';
import { DocsPagination, PaginationArrows } from '@/components/docs/pagination';
import { TableOfContents } from '@/components/docs/table-of-contents';

const pages = legacySource.getPages().map((page) => page.url);

function VersionBanner() {
  return (
    <div
      role="note"
      className="rounded-[var(--radius)] border border-border bg-muted/40 px-4 py-3 text-sm leading-6 text-muted-foreground"
    >
      <p>
        You are reading the docs for <code>uitheme-web</code> 2.3 and{' '}
        <code>uitheme-cli</code> 1.4.0. The component pages show the latest
        controls. In an app on <code>uitheme-web</code>, install a control with{' '}
        <code>npx uitheme-cli@1.4.0 add &lt;name&gt;</code>.
      </p>
      <p className="mt-2">
        <Link
          href="/docs"
          prefetch={false}
          className="font-medium text-foreground underline underline-offset-3"
        >
          Read the latest docs
        </Link>
      </p>
    </div>
  );
}

export default async function Page(props: PageProps<'/docs/v2.3/[[...slug]]'>) {
  const params = await props.params;
  const page = legacySource.getPage(params.slug);

  if (!page) notFound();

  const MDX = page.data.body;

  const { previous, next } = getDocsPagination(
    getDocsNavigation(legacyDocsTree),
    page.url
  );

  return (
    <DocsPage
      id="main-content"
      tabIndex={-1}
      toc={page.data.toc}
      full={page.data.full}
      className={cn(
        'gap-12 px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] pt-6 pb-[max(3rem,env(safe-area-inset-bottom))] sm:px-8 md:pt-6 xl:px-12 xl:pt-6',
        page.data.full ? 'max-w-6xl' : 'max-w-3xl'
      )}
      breadcrumb={{ enabled: false }}
      footer={{ enabled: false }}
      tableOfContent={{ component: <TableOfContents items={page.data.toc} /> }}
      tableOfContentPopover={{ enabled: false }}
    >
      <VersionBanner />
      <header>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="min-w-0 max-w-full text-base font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-lg md:text-xl lg:text-2xl">
            {page.data.title}
          </h1>
          <PaginationArrows previous={previous} next={next} />
        </div>
        <p className="mt-4 text-base text-pretty text-muted-foreground lg:text-balance">
          {page.data.description}
        </p>
      </header>
      <Prose>
        <MDX
          components={getMDXComponents({
            // links to a page that exists in 2.3 stay in the 2.3 docs
            a: ({ href, ...rest }: ComponentProps<'a'>) => (
              <FumadocsLink
                {...rest}
                href={href && legacyDocsHref(href, pages)}
              />
            ),
            Card: ({ href, ...rest }: CardProps) => (
              <MdxCard {...rest} href={href && legacyDocsHref(href, pages)} />
            ),
          })}
        />
      </Prose>
      <DocsPagination previous={previous} next={next} />
    </DocsPage>
  );
}

export function generateStaticParams() {
  return legacySource.generateParams();
}

export async function generateMetadata(
  props: PageProps<'/docs/v2.3/[[...slug]]'>
): Promise<Metadata> {
  const params = await props.params;
  const page = legacySource.getPage(params.slug);

  if (!page) notFound();

  const title = `${page.data.metaTitle ?? page.data.title} (uitheme-web 2.3)`;

  return {
    title,
    description: page.data.description,
    alternates: { canonical: page.url },
    // search engines index the latest docs only
    robots: { index: false, follow: true },
    openGraph: {
      type: 'article',
      url: page.url,
      siteName: 'UI-Theme',
      title,
      description: page.data.description,
    },
  };
}
