import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { adminColumn } from './Shell';

/** Always shows which branch/event is being edited (spec §7). */
export function ScopeBar({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="You are editing" className="border-b border-border bg-white/80 backdrop-blur">
      <ol className={`${adminColumn} flex flex-wrap items-center gap-1 py-3 text-sm`}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight aria-hidden className="size-4 text-muted-foreground" />}
              {it.href && !last ? (
                <Link href={it.href} className="inline-flex min-h-7 items-center rounded-md px-1 text-muted-foreground transition-colors hover:bg-navy-50 hover:text-foreground">{it.label}</Link>
              ) : (
                <span aria-current={last ? 'location' : undefined} className={last ? 'px-1 font-semibold' : 'px-1 text-muted-foreground'}>{it.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
