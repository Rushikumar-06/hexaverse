export { cn } from "cn"

/** Fixed match labels; keys are stored on the match. */
export const CATEGORIES = { mens: "Men's", womens: "Women's" } as const;
export const ROUNDS = {
  'round-1': 'Round 1', qualifier: 'Qualifier', 'winners-match': "Winners' match", 'losers-match': "Losers' match",
  final: 'Final',
} as const;
export const ROUND_KEYS = Object.keys(ROUNDS) as [keyof typeof ROUNDS, ...(keyof typeof ROUNDS)[]];

export function currentRound(value: unknown): keyof typeof ROUNDS | null {
  return typeof value === 'string' && Object.hasOwn(ROUNDS, value) ? value as keyof typeof ROUNDS : null;
}

/** Auto-fixture bracket positions (stored as match.slot). */
const SLOTS: Record<string, string> = {
  E1: 'Opening match 1', E2: 'Opening match 2', E3: 'Opening match 3', E4: 'Opening match 4', R1: 'Round 1',
  R1a: 'Round 1 · Match 1', R1b: 'Round 1 · Match 2', WM: "Winners' match", LM: "Losers' match", Q: 'Qualifier', F: 'Final',
};
export const slotName = (slot: string) => SLOTS[slot] ?? slot;
/** Final points by sport type and participation: [winner, runner-up]. */
export const FINAL_POINTS = { outdoor: { team: [7, 5], solo: [5, 3] }, indoor: { team: [5, 3], solo: [3, 1] } } as const;
