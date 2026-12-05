import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** Always shows which branch/event is being edited (spec §7). */
export function ScopeBar({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="You are editing" className="border-b border-border bg-card">
      <ol className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-2.5 text-sm md:px-8">
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight aria-hidden className="size-4 text-muted-foreground" />}
              {it.href && !last ? (
                <Link href={it.href} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{it.label}</Link>
              ) : (
                <span aria-current={last ? 'location' : undefined} className={last ? 'font-semibold' : 'text-muted-foreground'}>{it.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
