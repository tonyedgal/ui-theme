import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Card, type CardProps } from 'fumadocs-ui/components/card';
import Link from 'fumadocs-core/link';
import type { ComponentProps, ComponentType } from 'react';
import { cn } from '@/lib/utils';
import type { MDXComponents } from 'mdx/types';
import { MdxPre, ScrollableTable } from '@/components/docs/prose';

// SAFETY: Card spreads its other props onto fumadocs-core Link, which accepts
// prefetch. Only the CardProps type leaves it out.
const LinkCard = Card as ComponentType<CardProps & { prefetch?: boolean }>;

// Component pages are about 1 MB each, and every prefetch is a Vercel ISR read.
export function MdxLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} prefetch={false} />;
}

export function MdxCard({ className, ...props }: CardProps) {
  return (
    <LinkCard
      {...props}
      prefetch={false}
      className={cn(
        'not-prose font-normal no-underline [&>p]:text-xs [&>p]:font-light [&>p]:leading-5',
        className
      )}
    />
  );
}

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    a: MdxLink,
    pre: MdxPre,
    table: ScrollableTable,
    Card: MdxCard,
    ...components,
  };
}
