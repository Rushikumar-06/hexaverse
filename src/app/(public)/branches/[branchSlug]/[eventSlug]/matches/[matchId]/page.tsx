import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { LiveDot } from '@/components/fest/motion';
import { SportIcon } from '@/components/fest/SportIcon';
import { matchTitle } from '@/components/public/MatchCard';
import { RefreshButton } from '@/components/public/RefreshButton';
import { ShareButton } from '@/components/public/ShareButton';
import { indexLookups, MatchStatus, MediaImg } from '@/components/public/bits';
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
  const sport = ix.sport.get(String(m.sportId));
  const live = m.status === 'ongoing';
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const day = toKolkataDate(new Date(m.scheduledAt));
  const sides = [
    { h: h1, id: m.house1Id },
    { h: h2, id: m.house2Id },
  ];
  return (
    <>
      <Link href={`${base}/matches`} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-extrabold tracking-[0.14em] text-gold uppercase hover:text-white">
        <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> All matches
      </Link>
      {live && (
        <p className="mt-2 flex min-h-12 items-center gap-3 rounded-full bg-gold px-5 text-sm font-extrabold tracking-[0.14em] text-on-gold uppercase">
          <LiveDot className="text-on-gold" /> Happening now · refresh for the result
        </p>
      )}
      <article className={cn('mt-4 overflow-hidden rounded-lg bg-surface ring-1', live ? 'ring-gold/60' : 'ring-white/8')}>
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-6 md:px-10 md:pt-8">
          <h2 className={cn('flex min-w-0 items-center gap-2.5 font-sans text-sm font-extrabold tracking-[0.14em] uppercase', live ? 'text-gold' : 'text-muted')}>
            <SportIcon name={sport?.name ?? ''} className="size-5 shrink-0" />
            <span className="min-w-0 break-words">{title}</span>
          </h2>
          <MatchStatus status={m.status} />
        </header>
        <div className="grid gap-3 px-5 pt-6 pb-8 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch md:gap-6 md:px-10 md:pb-10">
          {sides.map(({ h, id }, i) => {
            const won = decided && String(m.winnerHouseId) === String(id);
            const block = (
              <div className={cn('relative flex h-full min-h-36 flex-col justify-between gap-4 overflow-hidden rounded-lg bg-raised p-5 md:min-h-52 md:p-6', won && 'ring-2 ring-gold', decided && !won && 'opacity-60')}>
                {/* The house colour block, always beside the name. */}
                <span aria-hidden className="absolute inset-x-0 top-0 h-2 ring-1 ring-white/20 ring-inset" style={{ background: h?.colour ?? 'transparent' }} />
                <span className="flex items-center gap-3">
                  {h?.logoMediaId ? (
                    <MediaImg fallback={h.name.charAt(0).toUpperCase()} id={h.logoMediaId} alt="" width={56} height={56} sizes="56px" priority className="team-logo size-14" />
                  ) : (
                    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl font-display text-3xl ring-1 ring-white/20" style={{ background: h?.colour ?? 'transparent' }}>
                      <span className="rounded bg-ground/70 px-1.5 text-white">{(h?.name ?? '?').charAt(0).toUpperCase()}</span>
                    </span>
                  )}
                  {won && (
                    <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1.5 text-[0.75rem] font-extrabold tracking-[0.12em] text-on-gold uppercase">
                      <Trophy aria-hidden className="size-4" /> Winner
                    </span>
                  )}
                </span>
                <span className="display text-[clamp(2rem,6vw,3.25rem)] leading-[0.95] break-words">{h?.name ?? 'TBD'}</span>
              </div>
            );
            return [
              i === 1 && <span key="vs" aria-hidden className="display self-center text-center text-4xl text-gold md:text-6xl">vs</span>,
              h ? <Link key={`${i}-${String(id)}`} href={`${base}/houses/${h.slug}`} className="tap block rounded-lg">{block}</Link> : <div key={`${i}-tbd`}>{block}</div>,
            ];
          })}
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/8 px-5 py-5 md:px-10">
          <dl className="flex items-center gap-3 text-base font-bold">
            <CalendarDays aria-hidden className="size-5 text-gold" />
            <dt className="sr-only">Date</dt>
            <dd><time dateTime={day}>{formatDay(day)}</time></dd>
          </dl>
          <span className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm text-muted">As of {formatKolkata(new Date())}.</span>
            <RefreshButton /><ShareButton title={`${h1?.name ?? 'TBD'} vs ${h2?.name ?? 'TBD'} · ${ev.name}`} />
          </span>
        </footer>
      </article>
    </>
  );
}
