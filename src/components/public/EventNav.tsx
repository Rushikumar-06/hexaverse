'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarClock, Shield, Swords, Trophy, Volleyball } from 'lucide-react';
import { cn } from 'cn';
import { LinkPending } from './LinkPending';

const TABS = [
  { path: '', label: 'Today', icon: CalendarClock },
  { path: '/matches', label: 'Matches', icon: Swords },
  { path: '/leaderboard', label: 'Standings', icon: Trophy },
  { path: '/houses', label: 'Houses', icon: Shield },
  { path: '/sports', label: 'Sports', icon: Volleyball },
];

export function EventNav({ base }: { base: string }) {
  const path = usePathname();
  const current = (p: string) => (p === '' ? path === base : path.startsWith(base + p));
  return (
    <>
      <nav aria-label="Event sections" className="sticky top-16 z-30 hidden border-b border-white/8 bg-ground/95 backdrop-blur md:block">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 md:px-4">
          {TABS.map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'tab-ink relative flex h-14 shrink-0 items-center gap-2 px-3 text-[0.8rem] font-extrabold tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-150',
                  current(t.path) ? 'text-white [&>svg]:text-gold' : 'text-muted hover:text-white',
                )}
              >
                <t.icon aria-hidden className="size-4" />
                {t.label}
                <LinkPending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Event sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="grid grid-cols-5">
          {TABS.map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors',
                  current(t.path) ? 'text-white' : 'text-muted',
                )}
              >
                <span className={cn('flex h-7 w-12 rounded-full items-center justify-center border-2 transition-colors duration-150', current(t.path) ? 'border-transparent bg-gold text-on-gold' : 'border-transparent')}><t.icon aria-hidden className="size-5" /></span>
                {t.label}
                <LinkPending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
