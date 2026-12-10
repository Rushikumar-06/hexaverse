import Link from 'next/link';
import { CATEGORIES, ROUNDS, slotName } from '@/lib/utils';
import { formatKolkata } from '@/lib/time';
import type { getPublicBracketFixtures } from '@/services/public';
import { BracketDiagram, BracketHouseRow, type BracketEdge } from './BracketDiagram';
import { MatchList, type PublicMatch } from './MatchCard';
import { HouseLogo, MatchStatus, type Index } from './bits';

type Fixture = Awaited<ReturnType<typeof getPublicBracketFixtures>>[number];
type Source = Fixture['src1'];
const sides = [1, 2] as const;
const groupKey = (match: PublicMatch) => `${match.sportId}:${match.category ?? ''}`;

function makeDiagram(fixtures: Fixture[]) {
  const byId = new Map(fixtures.map((fixture) => [String(fixture._id), fixture]));
  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const column = (id: string): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    const match = byId.get(id);
    if (!match || visiting.has(id)) return -1;
    visiting.add(id);
    const stage = 1 + Math.max(column(String(match.src1?.matchId)), column(String(match.src2?.matchId)));
    visiting.delete(id);
    depth.set(id, stage);
    return stage;
  };

  const columns: Fixture[][] = [];
  const edges: BracketEdge[] = [];
  for (const match of fixtures) {
    const to = String(match._id);
    const stage = column(to);
    (columns[stage] ??= []).push(match);
    for (const side of sides) {
      const source = match[`src${side}`];
      if (!source) continue;
      const from = String(source.matchId);
      const start = column(from);
      if (start < 0 || start >= stage) continue;
      const houseId = match[`house${side}Id`];
      edges.push({ from, to, side, take: source.take, skipsColumn: stage - start > 1, houseId: houseId ? String(houseId) : undefined });
    }
  }
  const sourceLabel = (source: Source) => {
    if (!source) return null;
    const match = byId.get(String(source.matchId));
    const result = source.take === 'winner' ? 'Winner' : 'Loser';
    return `${result} of ${match?.slot ? slotName(match.slot) : 'earlier match'}`;
  };
  return { columns, edges, sourceLabel };
}

function FixtureBracket({ fixtures, title, ix, base, house }: { fixtures: Fixture[]; title: string; ix: Index; base: string; house?: string }) {
  const { columns, edges, sourceLabel } = makeDiagram(fixtures);
  const houseIds = new Set(fixtures.flatMap((match) => [match.house1Id, match.house2Id].filter(Boolean).map(String)));
  const houses = Array.from(ix.house, ([id, h]) => ({ id, name: h.name })).filter(({ id }) => houseIds.has(id));
  const final = fixtures.find((match) => match.slot === 'F');
  const finalId = final && `bracket-final-${final._id}`;

  return (
    <>
      {edges.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-2"><span aria-hidden className="w-6 border-t-2 border-gold" />Winner advances</span>
          {edges.some((edge) => edge.take === 'loser') && <span className="inline-flex items-center gap-2"><span aria-hidden className="w-6 border-t-2 border-dashed border-muted" />Loser advances</span>}
        </div>
      )}
      <BracketDiagram label={`${title} bracket`} columns={columns.length} edges={edges} houses={houses} selectedHouse={house} finalId={columns.length > 1 ? finalId : undefined}>
        {columns.map((fixtures, index) => (
          <section key={index} className="grid min-w-0 gap-3 md:row-span-2 md:grid-rows-subgrid">
            <h4 className="border-b border-white/10 pb-2 text-sm font-extrabold text-gold">
              {[...new Set(fixtures.map((match) => match.round ? ROUNDS[match.round] : match.slot === 'F' ? 'Final' : 'Opening matches'))].join(' / ')}
            </h4>
            <ul className="grid content-center gap-5">
              {fixtures.map((match) => {
                const id = String(match._id);
                return (
                  <li key={id}>
                    <Link id={match.slot === 'F' ? finalId : undefined} href={`${base}/matches/${id}`} data-bracket-port={id} className="block scroll-mt-20 rounded-lg bg-surface ring-1 ring-white/10 hover:ring-gold/60 focus-visible:outline-2 focus-visible:outline-gold md:scroll-mt-36">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
                        <h5 className="font-extrabold text-white">{slotName(match.slot!)}</h5>
                        <MatchStatus status={match.status} />
                      </div>
                      {sides.map((side) => {
                        const houseId = match[`house${side}Id`];
                        const house = ix.house.get(String(houseId));
                        const from = sourceLabel(match[`src${side}`]);
                        const won = match.status === 'completed' && !!houseId && String(houseId) === String(match.winnerHouseId);
                        return (
                          <BracketHouseRow key={side} port={`${id}:${side}`} houseId={houseId ? String(houseId) : undefined}>
                            <HouseLogo house={house} size={28} />
                            <div className="min-w-0 flex-1 break-words">
                              <p className={won ? 'font-extrabold text-gold' : 'font-bold'}>{house?.name ?? from ?? 'TBD'}</p>
                              {house && from && <p className="text-xs text-muted">{from}</p>}
                            </div>
                            {won && <span className="text-xs font-bold text-gold">Won</span>}
                          </BracketHouseRow>
                        );
                      })}
                      <p className="border-t border-white/8 px-3 py-2 text-xs text-muted"><time dateTime={new Date(match.scheduledAt).toISOString()}>{formatKolkata(new Date(match.scheduledAt))}</time></p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </BracketDiagram>
    </>
  );
}

export function MatchBrackets({ matches, fixtures, ix, base, house }: { matches: PublicMatch[]; fixtures: Fixture[]; ix: Index; base: string; house?: string }) {
  const groups = Map.groupBy(matches, groupKey);
  const fixturesByGroup = Map.groupBy(fixtures, groupKey);
  const orderedGroups = Array.from(groups.values()).sort((a, b) =>
    (ix.sport.get(String(a[0].sportId))?.name ?? '').localeCompare(ix.sport.get(String(b[0].sportId))?.name ?? '') ||
    (a[0].category ?? '').localeCompare(b[0].category ?? ''),
  );

  return (
    <div className="grid gap-8">
      {orderedGroups.map((group) => {
        const { sportId, category } = group[0];
        const key = groupKey(group[0]);
        const title = [ix.sport.get(String(sportId))?.name ?? 'Matches', CATEGORIES[category as keyof typeof CATEGORIES]].filter(Boolean).join(' · ');
        const linked = group.some((match) => match.slot) ? fixturesByGroup.get(key) ?? [] : [];
        const linkedIds = new Set(linked.map((match) => String(match._id)));
        const unlinked = group.filter((match) => !linkedIds.has(String(match._id)));
        const contextual = linked.length + unlinked.length > group.length;
        return (
          <section key={key} className="min-w-0">
            <h3 className="display mb-3 break-words text-3xl">{title}</h3>
            {contextual && <p className="mb-3 text-sm text-muted">Full bracket shown for context.</p>}
            {linked.length > 0 && <FixtureBracket fixtures={linked} title={title} ix={ix} base={base} house={house} />}
            {unlinked.length > 0 && (
              <div className={linked.length ? 'mt-5' : undefined}>
                {linked.length > 0 && <p className="mb-3 text-sm text-muted">Matches outside this bracket</p>}
                <MatchList matches={unlinked} ix={ix} base={base} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
