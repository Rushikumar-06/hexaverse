import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { CountUp, Rise } from '@/components/fest/motion';
import { Empty, HouseLogo, PageTitle } from '@/components/public/bits';
import { LinkPending } from '@/components/public/LinkPending';
import { getPublicEvent, getPublicLeaderboard } from '@/services/public';

export const metadata: Metadata = { title: 'Houses' };

export default async function HousesPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/houses'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const rows = await getPublicLeaderboard(ev);
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  return (
    <>
      <PageTitle aside={rows.length ? `${rows.length} houses` : undefined}>Houses</PageTitle>
      {!rows.length && <Empty title="No houses yet">Houses appear here once the event team adds them.</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {rows.map(({ rank, house }, i) => (
          <Rise as="li" key={String(house._id)} delay={Math.min(i, 6) * 0.06}>
            <Link href={`${base}/houses/${house.slug}`} className="tap group relative flex h-full flex-col overflow-hidden rounded-lg bg-surface ring-1 ring-white/8 hover:ring-gold/50">
              <span aria-hidden className="block h-2 ring-1 ring-white/20 ring-inset" style={{ background: house.colour }} />
              <span className="flex flex-1 items-center gap-3 p-5">
                <HouseLogo house={house} size={64} />
                <span className="min-w-0 flex-1">
                  <span className="display block text-[1.75rem] leading-none break-words">{house.name}</span>
                  <span className="mt-3 flex items-baseline gap-2 text-sm font-bold tracking-[0.12em] text-muted uppercase">
                    <CountUp value={house.totalPoints} className="font-display text-3xl tracking-normal text-white" /> pts
                  </span>
                </span>
                <span className={`grid size-8 shrink-0 self-start place-items-center rounded-full font-display text-lg ${rank === 1 ? 'bg-gold text-on-gold' : 'bg-raised text-white'}`}>
                  <span className="sr-only">Rank </span>{rank}
                </span>
              </span>
              <span className="flex items-center justify-end gap-1 border-t border-white/8 px-5 py-3 text-sm font-bold group-hover:text-gold">House page <ArrowUpRight aria-hidden className="size-4" /></span>
              <LinkPending />
            </Link>
          </Rise>
        ))}
      </ul>
    </>
  );
}
