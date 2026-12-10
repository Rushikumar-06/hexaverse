import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight, ChevronLeft } from 'lucide-react';
import { LiveDot, Rise } from '@/components/fest/motion';
import { PosterHero } from '@/components/fest/Poster';
import { dateRange, Empty, Lifecycle, MediaImg } from '@/components/public/bits';
import { LinkPending } from '@/components/public/LinkPending';
import { getPublicBranch } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getPublicBranch((await params).branchSlug);
  return { title: r?.branch.name ?? 'Not found' };
}

const GROUPS = [
  { status: 'ongoing', title: 'On now' },
  { status: 'upcoming', title: 'Coming up' },
  { status: 'completed', title: 'Past events' },
] as const;

type BranchEvent = NonNullable<Awaited<ReturnType<typeof getPublicBranch>>>['events'][number];

/** One event card: banner (or the athletes art), name, dates, lifecycle. Shared by the visible list and the overflow disclosure. */
function EventCard({ e, status, slug }: { e: BranchEvent; status: string; slug: string }) {
  const live = status === 'ongoing';
  return (
    <Link
      href={`/branches/${slug}/${e.slug}`}
      className={`tap group relative flex h-full flex-col overflow-hidden rounded-lg bg-surface ring-1 hover:ring-gold/50 ${live ? 'ring-gold/40' : 'ring-white/8'}`}
    >
      <span className="relative block aspect-[16/7] overflow-hidden bg-raised">
        {e.bannerMediaId
          ? <MediaImg id={e.bannerMediaId} alt="" width={640} height={280} sizes="(min-width: 768px) 50vw, 100vw" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
          : <span aria-hidden className="poster-athletes absolute inset-0 opacity-55 transition-transform duration-500 ease-out group-hover:scale-[1.03]" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
      </span>
      <span className="relative flex flex-1 items-end justify-between gap-4 p-5 pt-0">
        <span className="min-w-0">
          <span className="display -mt-6 block text-3xl leading-[0.95] break-words text-balance md:text-4xl">{e.name}</span>
          <span className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold text-muted">
            <Lifecycle status={status} />
            {dateRange(e.startDate, e.endDate)}
          </span>
        </span>
        <ArrowUpRight aria-hidden className="size-9 shrink-0 rounded-full bg-raised p-2 text-gold transition-colors group-hover:bg-gold group-hover:text-on-gold" />
      </span>
      <LinkPending />
    </Link>
  );
}

const PAST_VISIBLE = 6;

export default async function BranchPage({ params }: Props) {
  const r = await getPublicBranch((await params).branchSlug);
  if (!r) notFound();
  const { branch, events } = r;
  const liveCount = events.filter((e) => e.lifecycleStatus === 'ongoing').length;
  return (
    <main className="flex-1">
      <PosterHero
        compact
        eyebrow={
          <>
            <Link href="/" className="group -ml-1 inline-flex min-h-11 items-center gap-1 hover:text-white">
              <ChevronLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              All branches
            </Link>
            {liveCount > 0 && <span className="inline-flex items-center gap-2 text-white"><LiveDot />{liveCount} live</span>}
          </>
        }
        lines={[branch.name]}
        sub={branch.description ? <span className="whitespace-pre-wrap">{branch.description}</span> : undefined}
        art="athletes"
      >
        {branch.logoMediaId && (
          <MediaImg fallback={branch.name.charAt(0).toUpperCase()} id={branch.logoMediaId} alt="" width={72} height={72} sizes="72px" priority className="team-logo mt-6 size-18" />
        )}
      </PosterHero>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6 md:py-16">
        {!events.length && <Empty title="No events published yet">Check back once the branch publishes its fest schedule.</Empty>}
        {GROUPS.map(({ status, title }) => {
          const list = events.filter((e) => e.lifecycleStatus === status);
          if (!list.length) return null;
          // Long seasons grow Past events without bound; show the latest few, disclose the rest.
          const capped = status === 'completed' && list.length > PAST_VISIBLE;
          const shown = capped ? list.slice(0, PAST_VISIBLE) : list;
          const rest = capped ? list.slice(PAST_VISIBLE) : [];
          return (
            <section key={status} className="mb-14">
              <h2 className="display mb-6 flex items-center gap-3 text-4xl md:text-5xl">
                {status === 'ongoing' && <LiveDot className="text-gold" />}
                {title}
              </h2>
              <ul className="grid gap-5 md:grid-cols-2 md:gap-6">
                {shown.map((e, i) => <Rise as="li" key={String(e._id)} delay={Math.min(i, 6) * 0.06}><EventCard e={e} status={status} slug={branch.slug} /></Rise>)}
              </ul>
              {rest.length > 0 && (
                <details className="mt-5 rounded-lg bg-surface px-5 py-4 ring-1 ring-white/6">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold tracking-[0.14em] uppercase hover:text-gold">
                    Show all {list.length} past events
                  </summary>
                  <ul className="mt-4 grid gap-5 md:grid-cols-2 md:gap-6">
                    {rest.map((e) => <li key={String(e._id)}><EventCard e={e} status={status} slug={branch.slug} /></li>)}
                  </ul>
                </details>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
