import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { matchTitle } from '@/components/public/MatchCard';
import { RefreshButton } from '@/components/public/RefreshButton';
import { ShareButton } from '@/components/public/ShareButton';
import { indexLookups, MatchStatus, MediaImg, Swatch } from '@/components/public/bits';
import { formatDay, formatKolkata, toKolkataDate } from '@/lib/time';
import { getPublicEvent, getPublicLookups, getPublicMatch } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]/[eventSlug]/matches/[matchId]'>;

async function load(params: Props['params']) {
  const { branchSlug, eventSlug, matchId } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  const m = ev && (await getPublicMatch(ev, matchId));
  if (!ev || !m) return null;
  const ix = indexLookups(await getPublicLookups(ev));
  const h1 = ix.house.get(String(m.house1Id));
  const h2 = ix.house.get(String(m.house2Id));
  return { ev, m, ix, h1, h2 };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  return { title: d ? `${d.h1?.name ?? 'TBD'} vs ${d.h2?.name ?? 'TBD'}` : 'Not found' };
}

export default async function MatchPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { ev, m, ix, h1, h2 } = d;
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const title = matchTitle(m, ix) || 'Match';
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const sides = [
    { h: h1, id: m.house1Id },
    { h: h2, id: m.house2Id },
  ];
  return (
    <>
      <Link href={`${base}/matches`} className="group mt-6 inline-flex h-11 items-center gap-2 text-base font-semibold text-primary">
        <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> <span className="draw">All matches</span>
      </Link>
      <article className={cn('surface mt-2 overflow-hidden', m.status === 'ongoing' && 'live-ring')}>
        <div className="field px-5 pt-6 pb-8 md:px-10 md:pt-8 md:pb-12">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="kicker text-muted-on-navy">{title}</h2>
            <MatchStatus status={m.status} />
          </div>
          <div className="enter mt-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 md:gap-8">
            {sides.map(({ h, id }, i) => {
              const won = decided && String(m.winnerHouseId) === String(id);
              return [
                i === 1 && <span key="vs" aria-hidden className="display text-3xl text-white/30 md:text-5xl">vs</span>,
                <div key={`${i}-${String(id)}`} className={cn('flex min-w-0 flex-col gap-3', i === 0 ? 'items-start text-left' : 'items-end text-right', decided && !won && 'opacity-60')}>
                  {h ? (
                  <Link href={`${base}/houses/${h.slug}`} className={cn('flex min-h-11 max-w-full min-w-0 items-center gap-3 text-lg font-bold underline-offset-4 hover:underline md:text-2xl', i === 1 && 'flex-row-reverse')}>
                    {h.logoMediaId ? (
                      <MediaImg fallback={h.name.charAt(0).toUpperCase()} id={h.logoMediaId} alt="" width={48} height={48} sizes="48px" priority className="team-logo size-10 md:size-12" />
                    ) : (
                      <Swatch colour={h.colour} className="size-4" />
                    )}
                    <span className="truncate">{h.name}</span>
                  </Link>
                  ) : (
                  <span className={cn('flex min-h-11 max-w-full min-w-0 items-center gap-3 text-lg font-bold text-ink-faint md:text-2xl', i === 1 && 'flex-row-reverse')}>
                    <span className="truncate">TBD</span>
                  </span>
                  )}
                  {won && (
                    <span className="inline-flex items-center gap-1.5 border-[3px] border-ink bg-accent px-3 py-1 font-mono text-[0.75rem] font-bold tracking-[0.12em] text-ink uppercase">
                      <Trophy aria-hidden className="size-4" /> Winner
                    </span>
                  )}
                </div>,
              ];
            })}
          </div>
        </div>
        <div className="p-6 md:px-10 md:py-8">
        <dl className="text-base">
          <div className="flex items-center gap-3">
            <CalendarDays aria-hidden className="size-5 text-muted-foreground" />
            <dt className="sr-only">Date</dt>
            <dd><time dateTime={toKolkataDate(new Date(m.scheduledAt))}>{formatDay(toKolkataDate(new Date(m.scheduledAt)))}</time></dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">As of {formatKolkata(new Date())}.</p>
          <span className="flex flex-wrap gap-2"><RefreshButton /><ShareButton title={`${h1?.name ?? 'TBD'} vs ${h2?.name ?? 'TBD'} · ${ev.name}`} /></span>
        </div>
        </div>
      </article>
    </>
  );
}
