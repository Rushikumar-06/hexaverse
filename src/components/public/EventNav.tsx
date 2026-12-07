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
      <nav aria-label="Event sections" className="sticky top-16 z-30 hidden border-b-[3px] border-ink bg-paper/95 backdrop-blur md:block">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 md:px-4">
          {TABS.map((t, i) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'tab-ink mono flex h-14 shrink-0 items-center gap-2 px-3 text-[0.75rem] font-bold tracking-[0.18em] whitespace-nowrap uppercase transition-colors duration-150',
                  current(t.path) ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink',
                )}
              >
                <span aria-hidden className={current(t.path) ? 'text-accent' : 'text-ink-faint'}>0{i + 1}</span>
                <t.icon aria-hidden className="size-4" />
                {t.label}
                <LinkPending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Event sections" className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-ink bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {TABS.map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'mono relative flex h-16 flex-col items-center justify-center gap-1 text-[0.625rem] font-bold tracking-[0.08em] whitespace-nowrap uppercase transition-colors',
                  current(t.path) ? 'text-ink' : 'text-ink-faint',
                )}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center border-2 transition-colors duration-150', current(t.path) ? 'border-ink bg-ink text-paper' : 'border-transparent')}><t.icon aria-hidden className="size-5" /></span>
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
