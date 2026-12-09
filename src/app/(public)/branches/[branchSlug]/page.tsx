import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dateRange, Empty, MediaImg } from '@/components/public/bits';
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

/** One event row: banner, name, dates, live marker. Shared by the visible list and the overflow disclosure. */
function EventRow({ e, status, slug }: { e: BranchEvent; status: string; slug: string }) {
  return (
    <li key={String(e._id)}>
      <Link
        href={`/branches/${slug}/${e.slug}`}
        className={`surface lift group relative flex items-center gap-4 overflow-hidden pr-4 md:gap-5 md:pr-5 ${status === 'ongoing' ? 'live-ring' : ''}`}
      >
        {e.bannerMediaId && <span className="block h-24 w-28 shrink-0 overflow-hidden md:h-28 md:w-36"><MediaImg id={e.bannerMediaId} alt="" width={144} height={112} sizes="144px" className="size-full transition-transform duration-500 ease-out group-hover:scale-[1.03]" /></span>}
        <span className={`min-w-0 flex-1 py-5 ${e.bannerMediaId ? '' : 'pl-6'}`}>
          <span className="display block text-2xl text-balance md:text-3xl">{e.name}</span>
          <span className="mt-2 block text-sm text-muted-foreground">{dateRange(e.startDate, e.endDate)}</span>
          {status === 'ongoing' && <span className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-live-600"><span aria-hidden className="live-dot" />On now</span>}
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-azure-600" />
        <LinkPending />
      </Link>
    </li>
  );
}

const PAST_VISIBLE = 6;

export default async function BranchPage({ params }: Props) {
  const r = await getPublicBranch((await params).branchSlug);
  if (!r) notFound();
  const { branch, events } = r;
  return (
    <main className="flex-1">
      <section className="field">
        <div className="enter mx-auto max-w-6xl px-4 pt-6 pb-12 md:px-6 md:pt-8 md:pb-16">
          <Link href="/" className="group -ml-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-on-navy hover:text-white">
            <ChevronLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            <span className="kicker">All branches</span>
          </Link>
          <div className="mt-2 flex items-center gap-5">
            {branch.logoMediaId && <MediaImg fallback={branch.name.charAt(0).toUpperCase()} id={branch.logoMediaId} alt="" width={80} height={80} sizes="80px" priority className="team-logo size-20" />}
            <h1 className="display text-[clamp(2.75rem,8vw,6rem)] text-balance">{branch.name}</h1>
          </div>
          {branch.description && <p className="mt-5 max-w-[60ch] text-lg whitespace-pre-wrap text-muted-on-navy">{branch.description}</p>}
        </div>
      </section>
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
              <h2 className="display mb-6 text-4xl md:text-5xl">{title}</h2>
              <ul className="deal grid gap-5 md:grid-cols-2 md:gap-6">
                {shown.map((e) => <EventRow key={String(e._id)} e={e} status={status} slug={branch.slug} />)}
              </ul>
              {rest.length > 0 && (
                <details className="surface mt-5 px-5 py-4">
                  <summary className="cursor-pointer font-mono text-[0.72rem] font-bold tracking-[0.2em] uppercase hover:text-accent">
                    Show all {list.length} past events
                  </summary>
                  <ul className="mt-4 grid gap-5 md:grid-cols-2 md:gap-6">
                    {rest.map((e) => <EventRow key={String(e._id)} e={e} status={status} slug={branch.slug} />)}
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
