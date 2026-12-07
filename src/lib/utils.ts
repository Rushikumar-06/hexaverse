export { cn } from "cn"

/** Fixed match labels; keys are stored on the match. */
export const CATEGORIES = { mens: "Men's", womens: "Women's" } as const;
export const ROUNDS = {
  'round-1': 'Round 1', qualifier: 'Qualifier', 'winners-match': "Winners' match", 'losers-match': "Losers' match",
  eliminator: 'Eliminator', 'semi-final': 'Semi-final', final: 'Final',
} as const;
export const ROUND_KEYS = Object.keys(ROUNDS) as [keyof typeof ROUNDS, ...(keyof typeof ROUNDS)[]];
