'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarClock, Megaphone, Shield, Swords, Trophy, Volleyball } from 'lucide-react';
import { cn } from 'cn';
import { LinkPending } from './LinkPending';

const TABS = [
  { path: '', label: 'Today', icon: CalendarClock },
  { path: '/matches', label: 'Matches', icon: Swords },
  { path: '/leaderboard', label: 'Standings', icon: Trophy },
  { path: '/houses', label: 'Houses', icon: Shield },
  { path: '/sports', label: 'Sports', icon: Volleyball },
  { path: '/announcements', label: 'News', icon: Megaphone, wide: true },
  { path: '/guidelines', label: 'Guidelines', icon: BookOpen, wide: true },
];

/**
 * Event sections: a fixed bottom tab bar on phones (five main tabs; News and Guidelines are
 * reached from the header links), a top strip with all seven on wider screens.
 */
export function EventNav({ base }: { base: string }) {
  const path = usePathname();
  const current = (p: string) => (p === '' ? path === base : path.startsWith(base + p));
  return (
    <>
      <nav aria-label="Event sections" className="sticky top-16 z-30 hidden border-b border-border bg-white/85 shadow-sm backdrop-blur-xl md:block">
        <ul className="mx-auto flex max-w-6xl gap-1 px-4 md:px-4">
          {TABS.map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'tab-ink relative flex h-14 items-center gap-2 px-3 text-[0.9375rem] font-semibold transition-colors duration-200',
                  current(t.path) ? 'text-navy-950' : 'text-muted-foreground hover:text-navy-950',
                )}
              >
                <t.icon aria-hidden className={cn('size-4 transition-colors', current(t.path) && 'text-azure-600')} />
                {t.label}
                <LinkPending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Event sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/95 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur-xl md:hidden">
        <ul className="grid grid-cols-5">
          {TABS.filter((t) => !t.wide).map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'relative flex h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold transition-colors',
                  current(t.path) ? 'text-white' : 'text-muted-on-navy',
                )}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-300', current(t.path) && 'bg-azure-600')}><t.icon aria-hidden className="size-5" /></span>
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
