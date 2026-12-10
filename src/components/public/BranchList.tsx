import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { listPublicBranches } from '@/services/public';
import { LiveDot, Rise } from '@/components/fest/motion';
import { Empty, MediaImg } from './bits';
import { LinkPending } from './LinkPending';

type Branches = Awaited<ReturnType<typeof listPublicBranches>>;

export function BranchList({ branches }: { branches: Branches }) {
  if (!branches.length) return <Empty title="No branches yet">Branches appear here once the fest team sets them up.</Empty>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
      {branches.map((b, i) => {
        const live = b.liveEvents > 0;
        return (
          <Rise as="li" key={String(b._id)} delay={Math.min(i, 6) * 0.06}>
            <Link
              href={`/branches/${b.slug}`}
              className={`tap group relative flex h-full min-h-28 items-center justify-between gap-4 overflow-hidden rounded-lg bg-surface p-5 ring-1 hover:ring-gold/50 ${live ? 'ring-gold/40' : 'ring-white/8'}`}
            >
              <span className="flex min-w-0 flex-1 items-center gap-4">
                {b.logoMediaId ? (
                  <MediaImg fallback={b.name.charAt(0).toUpperCase()} id={b.logoMediaId} alt="" width={56} height={56} sizes="56px" className="team-logo size-14" />
                ) : (
                  <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl bg-raised font-display text-2xl text-gold">{b.name.charAt(0).toUpperCase()}</span>
                )}
                <span className="min-w-0">
                  <span className="block text-xl leading-tight font-extrabold break-words">{b.name}</span>
                  <span className={`mt-1.5 inline-flex items-center gap-2 text-sm font-bold ${live ? 'text-gold' : 'text-muted'}`}>
                    {live && <LiveDot />}
                    {live ? `${b.liveEvents} live ${b.liveEvents === 1 ? 'event' : 'events'}` : 'View events'}
                  </span>
                </span>
              </span>
              <ArrowUpRight aria-hidden className="size-9 shrink-0 rounded-full bg-raised p-2 text-gold transition-colors group-hover:bg-gold group-hover:text-on-gold" />
              <LinkPending />
            </Link>
          </Rise>
        );
      })}
    </ul>
  );
}
