'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Megaphone, Pause, Play } from 'lucide-react';

/**
 * Scrolling strip of announcement titles. Pause is a real toggle button; reduced-motion users get
 * a static line (CSS in globals.css). The full list lives on the announcements page.
 */
export function AnnouncementTicker({ items, href }: { items: { id: string; title: string }[]; href: string }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  const line = items.map((a) => a.title).join('   •   ');
  return (
    <div className="border-b border-white/10 bg-navy-900 text-white">
      <div className="mx-auto flex max-w-6xl items-stretch md:px-6">
        <Link href={href} className="kicker flex shrink-0 items-center gap-2 bg-azure-600 px-4 text-[0.75rem] text-white transition-colors hover:bg-azure-700">
          <Megaphone aria-hidden className="size-4" />
          News
        </Link>
        <div
          className="ticker relative min-w-0 flex-1 overflow-hidden py-2.5"
          data-paused={paused || undefined}
          style={{ '--ticker-duration': `${Math.max(15, Math.round(line.length / 5))}s` } as React.CSSProperties}
        >
          <p className="ticker-track pl-4 text-base font-medium whitespace-nowrap text-white/90">
            <span>{line}</span>
            <span aria-hidden className="ticker-copy">{line}</span>
          </p>
        </div>
        <button
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
          className="ticker-toggle flex w-12 shrink-0 items-center justify-center text-muted-on-navy transition-colors hover:bg-white/10 hover:text-white"
        >
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          <span className="sr-only">Pause announcements</span>
        </button>
      </div>
    </div>
  );
}
