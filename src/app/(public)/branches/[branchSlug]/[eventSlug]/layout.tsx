import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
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
      <section className="field">
        <div className="enter mx-auto max-w-6xl px-4 pt-6 pb-10 md:px-6 md:pt-8 md:pb-14">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Link href={`/branches/${ev.branch.slug}`} className="group -ml-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-on-navy hover:text-white">
              <ChevronLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              <span className="kicker">{ev.branch.name}</span>
            </Link>
            <span className="flex gap-4 md:hidden">
              <Link href={`${base}/announcements`} className="inline-flex min-h-11 items-center text-sm font-semibold text-azure-400 underline underline-offset-4">News</Link>
              <Link href={`${base}/guidelines`} className="inline-flex min-h-11 items-center text-sm font-semibold text-azure-400 underline underline-offset-4">Guidelines</Link>
            </span>
          </div>
          <h1 className="display mt-2 text-[clamp(2.75rem,8vw,6rem)] text-balance">{ev.name}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Lifecycle status={ev.lifecycleStatus} />
            <span className="text-base font-medium text-muted-on-navy">{dateRange(ev.startDate, ev.endDate)}</span>
          </div>
        </div>
      </section>
      <AnnouncementTicker items={news.map((a) => ({ id: String(a._id), title: a.title }))} href={`${base}/announcements`} />
      <EventNav base={base} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-16 md:px-6">{children}</main>
    </>
  );
}
