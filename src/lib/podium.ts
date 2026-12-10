type Row = { rank: number; name: string; colour: string; points: number };
export type PodiumSlot = { place: 1 | 2 | 3; name: string; colour: string; points: number; height: number };

const HEIGHT = { 1: 1, 2: 0.72, 3: 0.55 } as const;
const ORDER = [2, 1, 3] as const; // visual order, left to right

/** The top three rows (input order breaks ties) as podium steps in visual order 2, 1, 3. */
export function podiumSlots(rows: Row[]): PodiumSlot[] {
  const top = rows.slice(0, 3);
  return ORDER.filter((p) => p <= top.length).map((p) => {
    const r = top[p - 1];
    return { place: p, name: r.name, colour: r.colour, points: r.points, height: HEIGHT[p] };
  });
}
