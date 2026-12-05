import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Volleyball } from 'lucide-react';
import { Empty, MediaImg, PageTitle } from '@/components/public/bits';
import { getPublicEvent, getPublicLookups } from '@/services/public';

export const metadata: Metadata = { title: 'Sports' };

export default async function SportsPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/sports'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const { sports, categories } = await getPublicLookups(ev);
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  return (
    <>
      <PageTitle>Sports</PageTitle>
      {!sports.length && <Empty title="No sports yet">Sports appear here once the event team adds them.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">
        {sports.map((s) => {
          const cats = categories.filter((c) => String(c.sportId) === String(s._id)).map((c) => c.name);
          return (
            <li key={String(s._id)}>
              <Link
                href={`${base}/sports/${s.slug}`}
                className="flex items-center gap-4 overflow-hidden rounded-xl border border-border bg-white pr-4 transition-[border-color,box-shadow] duration-150 hover:border-azure-600 hover:shadow-[0_2px_8px_rgb(1_25_49/0.08)]"
              >
                {s.imageMediaId ? (
                  <MediaImg id={s.imageMediaId} alt="" width={112} height={84} sizes="112px" className="h-21 w-28 shrink-0" />
                ) : (
                  <span aria-hidden className="flex h-21 w-28 shrink-0 items-center justify-center bg-navy-100 text-navy-600">
                    <Volleyball className="size-8" />
                  </span>
                )}
                <span className="min-w-0 flex-1 py-3">
                  <span className="block text-lg font-bold">{s.name}</span>
                  {cats.length > 0 && <span className="block truncate text-sm text-muted-foreground">{cats.join(' · ')}</span>}
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
