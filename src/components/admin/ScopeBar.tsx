import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { adminColumn } from './Shell';

/** Always shows which branch/event is being edited (spec §7). */
export function ScopeBar({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="You are editing" className="border-b border-white/8 bg-ground">
      <ol className={`${adminColumn} flex flex-wrap items-center gap-x-1 py-2 text-xs sm:text-sm`}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className={`flex min-w-0 items-center gap-1 ${i < items.length - 2 ? 'max-sm:hidden' : ''}`}>
              {i > 0 && <ChevronRight aria-hidden className={`size-4 shrink-0 text-muted ${i === items.length - 2 ? 'max-sm:hidden' : ''}`} />}
              {it.href && !last ? (
                <Link href={it.href} className="inline-flex min-h-10 items-center rounded-full px-1.5 text-muted wrap-anywhere transition-colors hover:bg-raised hover:text-white">{it.label}</Link>
              ) : (
                <span aria-current={last ? 'location' : undefined} className={last ? 'px-1.5 font-bold text-gold wrap-anywhere' : 'px-1.5 text-muted wrap-anywhere'}>{it.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
