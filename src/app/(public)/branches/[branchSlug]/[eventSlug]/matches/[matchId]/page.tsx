import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarClock, MapPin, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { matchTitle } from '@/components/public/MatchCard';
import { ShareButton } from '@/components/public/ShareButton';
import { indexLookups, MatchStatus, MediaImg, Swatch } from '@/components/public/bits';
import { formatKolkata } from '@/lib/time';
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
  return { title: d ? `${d.h1?.name} vs ${d.h2?.name}` : 'Not found' };
}

export default async function MatchPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { ev, m, ix, h1, h2 } = d;
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const title = matchTitle(m, ix) || 'Match';
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const sides = [
    { h: h1, id: m.house1Id, score: m.house1Score },
    { h: h2, id: m.house2Id, score: m.house2Score },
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
            {sides.map(({ h, id, score }, i) => {
              const won = decided && String(m.winnerHouseId) === String(id);
              return [
                i === 1 && <span key="vs" aria-hidden className="display text-3xl text-white/30 md:text-5xl">:</span>,
                <div key={String(id)} className={cn('flex min-w-0 flex-col gap-3', i === 0 ? 'items-start text-left' : 'items-end text-right', decided && !won && 'opacity-60')}>
                  <span className={cn('display text-[clamp(4.5rem,16vw,9rem)] leading-[0.8]', score == null && 'text-white/25')}>
                    {score ?? '–'}
                    {score == null && <span className="sr-only">no score yet</span>}
                  </span>
                  <Link href={h ? `${base}/houses/${h.slug}` : base} className={cn('flex min-h-11 max-w-full min-w-0 items-center gap-3 text-lg font-bold underline-offset-4 hover:underline md:text-2xl', i === 1 && 'flex-row-reverse')}>
                    {h?.logoMediaId ? (
                      <MediaImg id={h.logoMediaId} alt="" width={48} height={48} sizes="48px" priority className="size-10 shrink-0 rounded-lg md:size-12" />
                    ) : (
                      <Swatch colour={h?.colour} className="size-4" />
                    )}
                    <span className="truncate">{h?.name ?? 'House'}</span>
                  </Link>
                  {won && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[0.75rem] font-bold tracking-[0.12em] text-navy-950 uppercase">
                      <Trophy aria-hidden className="size-4" /> Winner
                    </span>
                  )}
                </div>,
              ];
            })}
          </div>
        </div>
        <div className="p-6 md:px-10 md:py-8">
        <dl className="grid gap-3 text-base sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <CalendarClock aria-hidden className="size-5 text-muted-foreground" />
            <dt className="sr-only">Date and start time</dt>
            <dd><time dateTime={new Date(m.scheduledAt).toISOString()}>{formatKolkata(m.scheduledAt)}</time></dd>
          </div>
          <div className="flex items-center gap-3">
            <MapPin aria-hidden className="size-5 text-muted-foreground" />
            <dt className="sr-only">Playing area</dt>
            <dd>{m.playingArea || 'Playing area to be announced'}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">As of {formatKolkata(new Date())}. Refresh for the latest score.</p>
          <ShareButton title={`${h1?.name} vs ${h2?.name} · ${ev.name}`} />
        </div>
        </div>
      </article>
    </>
  );
}
