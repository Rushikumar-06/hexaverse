import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { listPublicBranches } from '@/services/public';
import { Empty, MediaImg } from './bits';
import { LinkPending } from './LinkPending';

type Branches = Awaited<ReturnType<typeof listPublicBranches>>;

export function BranchList({ branches }: { branches: Branches }) {
  if (!branches.length) return <Empty title="No branches yet">Branches appear here once the fest team sets them up.</Empty>;
  return (
    <ul className="deal grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {branches.map((b) => {
        const live = b.liveEvents > 0;
        return (
          <li key={String(b._id)}>
            <Link
              href={`/branches/${b.slug}`}
              className={`surface lift group relative flex h-full min-h-40 flex-col justify-between gap-6 overflow-hidden p-6 ${live ? 'live-ring' : ''}`}
            >
              <span className="flex items-start justify-between gap-4">
                {b.logoMediaId ? (
                  <MediaImg id={b.logoMediaId} alt="" width={56} height={56} sizes="56px" className="size-14 shrink-0 rounded-xl" />
                ) : (
                  <span aria-hidden className="display flex size-14 items-center justify-center rounded-xl bg-navy-950 text-3xl text-white">
                    {b.name.charAt(0)}
                  </span>
                )}
                <ArrowUpRight aria-hidden className="size-6 text-muted-foreground transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-azure-600" />
              </span>
              <span className="block">
                <span className="display block text-3xl">{b.name}</span>
                <span className="mt-2 block text-sm font-semibold">
                  {live ? (
                    <span className="inline-flex items-center gap-2 text-live-600">
                      <span className="live-dot" aria-hidden />
                      {b.liveEvents === 1 ? '1 event on now' : `${b.liveEvents} events on now`}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">See events</span>
                  )}
                </span>
              </span>
              <LinkPending />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
