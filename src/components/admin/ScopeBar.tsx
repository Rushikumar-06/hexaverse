import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { adminColumn } from './Shell';

/** Always shows which branch/event is being edited (spec §7). */
export function ScopeBar({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="You are editing" className="border-b border-white/8 bg-ground">
      <ol className={`${adminColumn} flex flex-wrap items-center gap-1 py-1.5 text-sm`}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex min-w-0 items-center gap-1">
              {i > 0 && <ChevronRight aria-hidden className="size-4 text-muted" />}
              {it.href && !last ? (
                <Link href={it.href} className="inline-flex min-h-10 items-center rounded-full px-2 text-muted transition-colors hover:bg-raised hover:text-white">{it.label}</Link>
              ) : (
                <span aria-current={last ? 'location' : undefined} className={last ? 'px-2 font-bold text-gold break-words' : 'px-2 text-muted'}>{it.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
