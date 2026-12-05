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
      <Link href={`${base}/matches`} className="mt-4 inline-flex h-11 items-center gap-2 text-base font-semibold text-primary underline underline-offset-4">
        <ArrowLeft aria-hidden className="size-4" /> All matches
      </Link>
      <article className={cn('mt-2 rounded-2xl border bg-white p-5 md:p-7', m.status === 'ongoing' ? 'border-violet-600' : 'border-border')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold text-balance">{title}</h2>
          <MatchStatus status={m.status} />
        </div>
        <div className="mt-5 grid gap-3">
          {sides.map(({ h, id, score }) => {
            const won = decided && String(m.winnerHouseId) === String(id);
            return (
              <div key={String(id)} className={cn('flex items-center gap-4 rounded-xl px-4 py-3', won ? 'bg-navy-950 text-white' : 'bg-navy-50', decided && !won && 'text-muted-foreground')}>
                {h?.logoMediaId ? (
                  <MediaImg id={h.logoMediaId} alt="" width={48} height={48} sizes="48px" priority className="size-12 shrink-0 rounded-lg" />
                ) : (
                  <Swatch colour={h?.colour} className="size-6" />
                )}
                <Link href={h ? `${base}/houses/${h.slug}` : base} className="min-w-0 flex-1 text-xl font-bold underline-offset-4 hover:underline">
                  <span className="flex items-center gap-2">
                    {h?.logoMediaId && <Swatch colour={h.colour} />}
                    <span className="truncate">{h?.name ?? 'House'}</span>
                  </span>
                  {won && (
                    <span className="mt-0.5 flex items-center gap-1 text-sm font-bold text-white">
                      <Trophy aria-hidden className="size-4" /> Winner
                    </span>
                  )}
                </Link>
                <span className="text-5xl leading-none font-extrabold">
                  {score ?? '–'}
                  {score == null && <span className="sr-only">no score yet</span>}
                </span>
              </div>
            );
          })}
        </div>
        <dl className="mt-6 grid gap-3 text-base sm:grid-cols-2">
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
      </article>
    </>
  );
}
