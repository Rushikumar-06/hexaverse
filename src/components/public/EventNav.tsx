'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarClock, Megaphone, Shield, Swords, Trophy, Volleyball } from 'lucide-react';
import { cn } from 'cn';

const TABS = [
  { path: '', label: 'Today', icon: CalendarClock },
  { path: '/matches', label: 'Matches', icon: Swords },
  { path: '/leaderboard', label: 'Standings', icon: Trophy },
  { path: '/houses', label: 'Houses', icon: Shield },
  { path: '/sports', label: 'Sports', icon: Volleyball },
  { path: '/announcements', label: 'News', icon: Megaphone, wide: true },
  { path: '/guidelines', label: 'Guidelines', icon: BookOpen, wide: true },
];

/** Thin bar on the tapped tab while its page loads (no loading.tsx: hidden URLs must 404 before streaming). */
function Pending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={cn('absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary', pending ? 'motion-safe:animate-pulse' : 'hidden')} />;
}

/**
 * Event sections: a fixed bottom tab bar on phones (five main tabs; News and Guidelines are
 * reached from the header links), a top strip with all seven on wider screens.
 */
export function EventNav({ base }: { base: string }) {
  const path = usePathname();
  const current = (p: string) => (p === '' ? path === base : path.startsWith(base + p));
  return (
    <>
      <nav aria-label="Event sections" className="sticky top-0 z-20 hidden border-b border-border bg-white md:block">
        <ul className="mx-auto flex max-w-5xl gap-1 px-4">
          {TABS.map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'relative flex h-13 items-center gap-2 border-b-3 px-3 text-base font-semibold',
                  current(t.path) ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                <t.icon aria-hidden className="size-4" />
                {t.label}
                <Pending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Event sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {TABS.filter((t) => !t.wide).map((t) => (
            <li key={t.path}>
              <Link
                href={base + t.path}
                aria-current={current(t.path) ? 'page' : undefined}
                className={cn(
                  'relative flex h-16 flex-col items-center justify-center gap-1 border-t-3 text-[0.8125rem] font-semibold',
                  current(t.path) ? 'border-primary text-primary' : 'border-transparent text-muted-foreground',
                )}
              >
                <t.icon aria-hidden className="size-5" />
                {t.label}
                <Pending />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
