import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { ViewTransition } from 'react';
import { PosterHero } from '@/components/fest/Poster';
import { EventNav } from '@/components/public/EventNav';
import { dateRange, Lifecycle, MediaImg } from '@/components/public/bits';
import { getPublicEvent } from '@/services/public';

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
  return (
    <>
      <PosterHero
        compact
        eyebrow={
          <>
            <Link href={`/branches/${ev.branch.slug}`} className="group -ml-1 inline-flex min-h-11 items-center gap-1 hover:text-white">
              <ChevronLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              {ev.branch.name}
            </Link>
            <span aria-hidden className="hidden text-white/30 md:inline">·</span>
            <span className="text-muted">{dateRange(ev.startDate, ev.endDate)}</span>
            <Lifecycle status={ev.lifecycleStatus} />
          </>
        }
        lines={[ev.name]}
        art={ev.bannerMediaId ? <MediaImg id={ev.bannerMediaId} alt="" width={1280} height={720} sizes="(min-width: 768px) 66vw, 100vw" priority /> : 'athletes'}
      />
      <EventNav base={base} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-[calc(4rem+env(safe-area-inset-bottom))] md:px-6"><ViewTransition>{children}</ViewTransition></main>
    </>
  );
}
