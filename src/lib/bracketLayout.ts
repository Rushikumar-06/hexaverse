import type { BracketEdge } from '@/components/public/BracketDiagram';
import { slotName } from './utils';

type Id = { toString(): string };
type Source = { matchId: Id; take: 'winner' | 'loser' } | null | undefined;
export type BracketFixture = { _id: Id; slot?: string | null; src1?: Source; src2?: Source; house1Id?: Id | null; house2Id?: Id | null };

const sides = [1, 2] as const;

/** Columns (by depth from opening matches), connector edges and "Winner of X" labels for a bracket. */
export function makeDiagram<F extends BracketFixture>(fixtures: F[]) {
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

  const columns: F[][] = [];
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
