'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarDays, LayoutDashboard, Users } from 'lucide-react';
import { cn } from 'cn';

const icons = { dashboard: LayoutDashboard, branches: Building2, admins: Users, events: CalendarDays };
export type NavItem = { href: string; label: string; icon: keyof typeof icons };

/** Sidebar list on lg+, or (bottom) the phone/tablet tab bar styled like the public event nav. */
export function NavLinks({ items, bottom }: { items: NavItem[]; bottom?: boolean }) {
  const path = usePathname();
  return (
    <ul className={bottom ? 'grid auto-cols-fr grid-flow-col' : 'flex flex-col gap-1'}>
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const active = path === href || path.startsWith(href + '/');
        return (
          <li key={href}>
            {bottom ? (
              <Link href={href} aria-current={active ? 'page' : undefined} className={cn('flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors', active ? 'text-white' : 'text-muted')}>
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150', active && 'bg-gold text-on-gold')}><Icon aria-hidden className="size-5" /></span>
                {label}
              </Link>
            ) : (
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className="tap flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold whitespace-nowrap text-muted transition-colors hover:bg-raised hover:text-white aria-[current=page]:bg-gold aria-[current=page]:text-on-gold"
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
