'use client';

import { useLinkStatus } from 'next/link';
import { cn } from 'cn';

/**
 * Bar along the edge of the tapped link while its page loads. Public pages have no loading.tsx
 * (a Suspense boundary would send hidden URLs with HTTP 200), so this is the loading feedback.
 * Place inside a positioned <Link>.
 */
export function LinkPending({ edge = 'bottom' }: { edge?: 'top' | 'bottom' }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <span data-pending aria-hidden className={cn('absolute inset-x-0 h-1 bg-primary motion-safe:animate-pulse', edge === 'top' ? 'top-0' : 'bottom-0')} />;
}
