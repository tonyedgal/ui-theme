'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Import } from 'lucide-react';
import { cn } from '@/lib/utils';

const ThemeImportDialog = dynamic(() => import('./theme-import-dialog'), {
  ssr: false,
});

export function ThemeImportButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Import theme"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setRequested(true);
          setOpen(true);
        }}
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
          className
        )}
      >
        <Import className="size-3.5" aria-hidden="true" />
        <span className="lg:max-xl:hidden">Import</span>
      </button>
      {requested && <ThemeImportDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
