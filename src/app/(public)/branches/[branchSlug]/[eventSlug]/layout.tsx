import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AnnouncementTicker } from '@/components/public/AnnouncementTicker';
import { EventNav } from '@/components/public/EventNav';
import { dateRange, Lifecycle } from '@/components/public/bits';
import { getPublicEvent, listPublicAnnouncements } from '@/services/public';

type Props = LayoutProps<'/branches/[branchSlug]/[eventSlug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) return { title: 'Not found' };
  return { title: { default: ev.name, template: `%s · ${ev.name}` }, description: ev.description.slice(0, 160) || undefined };
}

export default async function EventLayout({ params, children }: Props) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const news = await listPublicAnnouncements(ev);
  return (
    <>
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-5xl px-4 pt-1 pb-5">
          <p className="text-sm font-semibold text-muted-on-navy">
            <Link href={`/branches/${ev.branch.slug}`} className="underline-offset-4 hover:underline">{ev.branch.name}</Link>
          </p>
          <h1 className="mt-0.5 text-[1.75rem] leading-tight font-extrabold tracking-tight text-balance md:text-4xl">{ev.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Lifecycle status={ev.lifecycleStatus} />
            <span className="text-base text-muted-on-navy">{dateRange(ev.startDate, ev.endDate)}</span>
            <span className="ml-auto flex gap-4 md:hidden">
              <Link href={`${base}/announcements`} className="text-base font-semibold text-azure-400 underline underline-offset-4">News</Link>
              <Link href={`${base}/guidelines`} className="text-base font-semibold text-azure-400 underline underline-offset-4">Guidelines</Link>
            </span>
          </div>
        </div>
      </section>
      <AnnouncementTicker items={news.map((a) => ({ id: String(a._id), title: a.title }))} href={`${base}/announcements`} />
      <EventNav base={base} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-8">{children}</main>
    </>
  );
}
