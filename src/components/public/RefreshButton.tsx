'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { cn } from 'cn';

/** Re-reads the page data without a full reload; sits beside the "As of" note. */
export function RefreshButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        router.refresh();
        setTimeout(() => setBusy(false), 1500);
      }}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 border-2 border-ink bg-card px-3 font-mono text-[0.7rem] font-bold tracking-[0.18em] text-ink uppercase transition-colors hover:bg-paper-deep disabled:opacity-60',
        className,
      )}
    >
      <RefreshCw aria-hidden className={cn('size-3.5', busy && 'animate-spin')} />
      {busy ? 'Refreshing' : 'Refresh scores'}
    </button>
  );
}
