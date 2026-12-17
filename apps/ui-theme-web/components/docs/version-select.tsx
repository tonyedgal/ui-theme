'use client';

import { Select } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  docsVersionFor,
  docsVersionHref,
  docsVersions,
  type DocsVersion,
} from '@/lib/docs-versions';

export function DocsVersionSelect({
  pages,
  onNavigate,
  className,
}: {
  pages: Record<DocsVersion, readonly string[]>;
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const value = docsVersionFor(pathname);

  return (
    <Select.Root
      items={docsVersions}
      value={value}
      onValueChange={(next) => {
        if (next === null || next === value) return;
        onNavigate?.();
        router.push(docsVersionHref(pathname, next, pages));
      }}
    >
      <Select.Label className="sr-only">Docs version</Select.Label>
      <Select.Trigger
        className={cn(
          'inline-flex h-7 min-w-0 max-w-full items-center justify-between gap-2 rounded-md px-2 text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
          className
        )}
      >
        <Select.Value className="min-w-0 truncate text-left" />
        <Select.Icon className="pointer-events-none flex shrink-0 items-center">
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          alignItemWithTrigger={false}
          align="end"
          sideOffset={6}
          className="z-70"
        >
          <Select.Popup className="min-w-[max(var(--anchor-width),10rem)] max-w-[var(--available-width)] rounded-[var(--radius)] border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Select.List>
              {docsVersions.map((version) => (
                <Select.Item
                  key={version.value}
                  value={version.value}
                  className="relative flex min-h-9 cursor-default select-none items-center rounded-[max(0px,calc(var(--radius)-4px))] py-1.5 pl-2 pr-8 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
                >
                  <Select.ItemText className="min-w-0 [overflow-wrap:anywhere]">
                    {version.label}
                  </Select.ItemText>
                  <Select.ItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                    <Check className="size-4" aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
