import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { listPublicBranches } from '@/services/public';
import { Empty, MediaImg } from './bits';
import { LinkPending } from './LinkPending';

type Branches = Awaited<ReturnType<typeof listPublicBranches>>;

export function BranchList({ branches }: { branches: Branches }) {
  if (!branches.length) return <Empty title="No branches yet">Branches appear here once the fest team sets them up.</Empty>;
  return (
    <ul className="deal grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
      {branches.map((b, i) => {
        const live = b.liveEvents > 0;
        return (
          <li key={String(b._id)}>
            <Link
              href={`/branches/${b.slug}`}
              className="surface lift group relative flex h-full min-h-36 flex-col justify-between gap-4 overflow-hidden bg-paper p-4 md:p-5"
            >
              <span className="flex items-start justify-between gap-4 md:gap-6">
                <span aria-hidden className="mono text-2xl font-extrabold text-ink/40">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {live ? (
                  <span className="stamp bg-accent text-ink">
                    <span className="live-dot" aria-hidden />
                    {b.liveEvents === 1 ? '1 live' : `${b.liveEvents} live`}
                  </span>
                ) : (
                  <ArrowUpRight aria-hidden className="size-6 text-ink-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
                )}
              </span>
              <span className="block">
                <span className="flex items-center gap-3">
                  {b.logoMediaId && (
                    <MediaImg id={b.logoMediaId} alt="" width={56} height={56} sizes="56px" className="size-12 shrink-0 border-2 border-ink" />
                  )}
                  <span className="display block text-2xl text-balance break-words md:text-3xl">{b.name}</span>
                </span>
                <span className="mono mt-3 block border-t-2 border-ink pt-3 text-[0.72rem] font-bold tracking-[0.18em] text-ink-soft uppercase">
                  {live ? (
                    <span className="inline-flex items-center gap-2 text-ink">
                      <span className="live-dot text-accent" aria-hidden />
                      {b.liveEvents === 1 ? '1 event on now' : `${b.liveEvents} events on now`}
                    </span>
                  ) : (
                    'See events →'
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
