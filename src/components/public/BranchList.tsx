import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { listPublicBranches } from '@/services/public';
import { Empty, MediaImg } from './bits';

type Branches = Awaited<ReturnType<typeof listPublicBranches>>;

export function BranchList({ branches }: { branches: Branches }) {
  if (!branches.length) return <Empty title="No branches yet">Branches appear here once the fest team sets them up.</Empty>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {branches.map((b) => (
        <li key={String(b._id)}>
          <Link
            href={`/branches/${b.slug}`}
            className="flex min-h-20 items-center gap-4 rounded-xl border border-border bg-white px-4 py-3 transition-[border-color,box-shadow] duration-150 hover:border-azure-600 hover:shadow-[0_2px_8px_rgb(1_25_49/0.08)]"
          >
            {b.logoMediaId ? (
              <MediaImg id={b.logoMediaId} alt="" width={56} height={56} sizes="56px" className="size-14 shrink-0 rounded-lg" />
            ) : (
              <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-navy-100 text-xl font-extrabold text-navy-800">
                {b.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-bold">{b.name}</span>
              <span className="block text-sm text-muted-foreground">
                {b.liveEvents > 0 ? (
                  <span className="font-bold text-violet-600">{b.liveEvents === 1 ? '1 event on now' : `${b.liveEvents} events on now`}</span>
                ) : (
                  'See events'
                )}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
