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
        'tap inline-flex min-h-11 items-center gap-2 rounded-full bg-raised px-4 text-xs font-extrabold tracking-[0.14em] text-white uppercase hover:bg-[#203670] disabled:opacity-60 [&>svg]:text-gold',
        className,
      )}
    >
      <RefreshCw aria-hidden className={cn('size-3.5', busy && 'animate-spin')} />
      {busy ? 'Refreshing' : 'Refresh scores'}
    </button>
  );
}
