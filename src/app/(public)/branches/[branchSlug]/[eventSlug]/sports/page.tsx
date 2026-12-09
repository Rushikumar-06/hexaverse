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
  const { sports } = await getPublicLookups(ev);
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  return (
    <>
      <PageTitle>Sports</PageTitle>
      {!sports.length && <Empty title="No sports yet">Sports appear here once the event team adds them.</Empty>}
      <ul className="deal grid gap-4 md:grid-cols-2">
        {sports.map((s) => {
          return (
            <li key={String(s._id)}>
              <Link
                href={`${base}/sports/${s.slug}`}
                className="group flex items-stretch surface lift overflow-hidden pr-4"
              >
                {s.imageMediaId ? (
                  <span className="relative block min-h-28 w-36 shrink-0 self-stretch overflow-hidden border-r border-hairline md:min-h-32 md:w-44">
                    <MediaImg id={s.imageMediaId} alt="" width={176} height={128} sizes="(min-width: 768px) 176px, 144px" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
                  </span>
                ) : (
                  <span aria-hidden className="field flex min-h-28 w-36 shrink-0 items-center justify-center border-r border-hairline text-azure-400 md:min-h-32 md:w-44">
                    <Volleyball className="size-10" />
                  </span>
                )}
                <span className="flex min-w-0 flex-1 items-center px-4 py-3">
                  <span className="display block text-3xl">{s.name}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 self-center text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
