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
            {branch.logoMediaId && <MediaImg id={branch.logoMediaId} alt="" width={80} height={80} sizes="80px" priority className="size-20 shrink-0 rounded-2xl ring-1 ring-white/20" />}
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
          return (
            <section key={status} className="mb-14">
              <h2 className="display mb-6 text-4xl md:text-5xl">{title}</h2>
              <ul className="deal grid gap-4 md:grid-cols-2">
                {list.map((e) => (
                  <li key={String(e._id)}>
                    <Link
                      href={`/branches/${branch.slug}/${e.slug}`}
                      className={`surface lift group relative flex items-center gap-5 overflow-hidden pr-5 ${status === 'ongoing' ? 'live-ring' : ''}`}
                    >
                      {e.bannerMediaId && <span className="block h-28 w-36 shrink-0 overflow-hidden"><MediaImg id={e.bannerMediaId} alt="" width={144} height={112} sizes="144px" className="size-full transition-transform duration-500 ease-out group-hover:scale-[1.03]" /></span>}
                      <span className={`min-w-0 flex-1 py-6 ${e.bannerMediaId ? '' : 'pl-6'}`}>
                        <span className="display block text-3xl text-balance">{e.name}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">{dateRange(e.startDate, e.endDate)}</span>
                        {status === 'ongoing' && <span className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-live-600"><span aria-hidden className="live-dot" />On now</span>}
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-azure-600" />
                      <LinkPending />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
