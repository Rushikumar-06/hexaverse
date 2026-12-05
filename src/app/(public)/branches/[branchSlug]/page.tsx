import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { dateRange, Empty, MediaImg } from '@/components/public/bits';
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
      <section className="bg-navy-950 text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 pt-2 pb-7">
          {branch.logoMediaId && <MediaImg id={branch.logoMediaId} alt="" width={64} height={64} sizes="64px" priority className="size-16 shrink-0 rounded-xl" />}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-on-navy">
              <Link href="/" className="underline-offset-4 hover:underline">All branches</Link>
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-balance">{branch.name}</h1>
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-5xl px-4 py-6">
        {branch.description && <p className="mb-6 max-w-[70ch] text-base whitespace-pre-wrap">{branch.description}</p>}
        {!events.length && <Empty title="No events published yet">Check back once the branch publishes its fest schedule.</Empty>}
        {GROUPS.map(({ status, title }) => {
          const list = events.filter((e) => e.lifecycleStatus === status);
          if (!list.length) return null;
          return (
            <section key={status} className="mb-8">
              <h2 className="mb-3 text-2xl font-extrabold tracking-tight">{title}</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((e) => (
                  <li key={String(e._id)}>
                    <Link
                      href={`/branches/${branch.slug}/${e.slug}`}
                      className={`flex items-center gap-4 overflow-hidden rounded-xl border bg-white pr-4 transition-[border-color,box-shadow] duration-150 hover:border-azure-600 hover:shadow-[0_2px_8px_rgb(1_25_49/0.08)] ${status === 'ongoing' ? 'border-violet-600' : 'border-border'}`}
                    >
                      {e.bannerMediaId ? (
                        <MediaImg id={e.bannerMediaId} alt="" width={128} height={96} sizes="128px" className="h-24 w-32 shrink-0" />
                      ) : (
                        <span aria-hidden className="flex h-24 w-32 shrink-0 items-center justify-center bg-navy-100 text-navy-600">
                          <CalendarDays className="size-8" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1 py-3">
                        <span className="block text-lg font-bold text-balance">{e.name}</span>
                        <span className="block text-sm text-muted-foreground">{dateRange(e.startDate, e.endDate)}</span>
                        {status === 'ongoing' && <span className="mt-1 block text-sm font-bold text-violet-600">On now</span>}
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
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
