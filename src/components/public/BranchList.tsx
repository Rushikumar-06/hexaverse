import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { listPublicBranches } from '@/services/public';
import { Empty, MediaImg } from './bits';
import { LinkPending } from './LinkPending';

type Branches = Awaited<ReturnType<typeof listPublicBranches>>;

export function BranchList({ branches }: { branches: Branches }) {
  if (!branches.length) return <Empty title="No branches yet">Branches appear here once the fest team sets them up.</Empty>;
  return (
    <ul className="deal grid gap-2 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
      {branches.map((b) => {
        const live = b.liveEvents > 0;
        return (
          <li key={String(b._id)}>
            <Link
              href={`/branches/${b.slug}`}
              className="lift group border border-ink bg-ink text-paper relative flex h-full min-h-22 items-center justify-between gap-3 border-l-4 border-l-accent overflow-hidden p-5"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3">
                {b.logoMediaId && <MediaImg fallback={b.name.charAt(0).toUpperCase()} id={b.logoMediaId} alt="" width={48} height={48} sizes="48px" className="team-logo size-12" />}
                <span className="min-w-0">
                  <span className="block font-heading text-2xl leading-tight font-extrabold break-words">{b.name}</span>
                  <span className="mt-1 inline-flex items-center gap-2 text-sm text-paper/80">
                    {live && <span className="size-2 rounded-full bg-accent" aria-hidden />}
                    {live ? `${b.liveEvents} live ${b.liveEvents === 1 ? 'event' : 'events'}` : 'View events'}
                  </span>
                </span>
              </span>
              <ArrowUpRight aria-hidden className="size-8 shrink-0 rounded-full bg-accent p-1.5 text-ink transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <LinkPending />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
