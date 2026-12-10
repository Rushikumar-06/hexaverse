import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { Rise } from '@/components/fest/motion';
import { SportIcon } from '@/components/fest/SportIcon';
import { Empty, MediaImg, PageTitle } from '@/components/public/bits';
import { LinkPending } from '@/components/public/LinkPending';
import { getPublicEvent, getPublicLookups } from '@/services/public';

export const metadata: Metadata = { title: 'Sports' };

const CATS: Record<string, string> = { mens: "Men's", womens: "Women's", both: "Men's & Women's" };
const TAG = 'inline-flex h-7 items-center rounded-full bg-raised px-3 text-[0.72rem] font-extrabold tracking-[0.12em] text-white uppercase ring-1 ring-white/10';

export default async function SportsPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/sports'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const { sports } = await getPublicLookups(ev);
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  return (
    <>
      <PageTitle aside={sports.length ? `${sports.length} ${sports.length === 1 ? 'sport' : 'sports'}` : undefined}>Sports</PageTitle>
      {!sports.length && <Empty title="No sports yet">Sports appear here once the event team adds them.</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {sports.map((s, i) => (
          <Rise as="li" key={String(s._id)} delay={Math.min(i, 6) * 0.06}>
            <Link href={`${base}/sports/${s.slug}`} className="tap group relative isolate flex h-full min-h-56 flex-col justify-between overflow-hidden rounded-lg bg-surface p-5 ring-1 ring-white/8 hover:ring-gold/50">
              {s.imageMediaId && (
                <>
                  <MediaImg id={s.imageMediaId} alt="" width={640} height={400} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="absolute inset-0 -z-10 size-full object-cover opacity-35 transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
                  <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface via-surface/70 to-surface/20" />
                </>
              )}
              <span className="flex items-start justify-between gap-3">
                <span aria-hidden className="sport-float grid size-16 place-items-center rounded-2xl bg-gold text-on-gold shadow-[0_12px_32px_rgb(255_197_49/0.25)]">
                  <SportIcon name={s.name} className="size-9" />
                </span>
                <ArrowUpRight aria-hidden className="size-9 shrink-0 rounded-full bg-raised p-2 text-gold transition-colors group-hover:bg-gold group-hover:text-on-gold" />
              </span>
              <span className="mt-8 block">
                <span className="display block text-[2rem] leading-[0.95] break-words text-balance">{s.name}</span>
                <span className="mt-3 flex flex-wrap gap-2">
                  <span className={TAG}>{s.participation === 'solo' ? 'Individual' : 'Team'}</span>
                  {s.categories && CATS[s.categories] && <span className={TAG}>{CATS[s.categories]}</span>}
                </span>
              </span>
              <LinkPending />
            </Link>
          </Rise>
        ))}
      </ul>
    </>
  );
}
