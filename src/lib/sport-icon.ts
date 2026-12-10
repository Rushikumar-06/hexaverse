export type SportIconKey =
  | 'basketball' | 'shuttlecock' | 'football' | 'volleyball' | 'chess-knight' | 'table-tennis'
  | 'tennis-ball' | 'gamepad-2' | 'baseball' | 'cricket' | 'kabaddi' | 'trophy';

// Checked in order: table tennis must win over tennis.
const TABLE: [RegExp, SportIconKey][] = [
  [/table tennis|\btt\b|ping ?pong/, 'table-tennis'],
  [/basketball/, 'basketball'],
  [/badminton|shuttle/, 'shuttlecock'],
  [/football|soccer/, 'football'],
  [/volleyball/, 'volleyball'],
  [/chess/, 'chess-knight'],
  [/tennis/, 'tennis-ball'],
  [/e-?sports|gaming|bgmi|valorant|fifa|free fire/, 'gamepad-2'],
  [/baseball/, 'baseball'],
  [/cricket/, 'cricket'],
  [/kabaddi/, 'kabaddi'],
];

export function sportIconKey(name: string): SportIconKey {
  const n = name.toLowerCase();
  return TABLE.find(([re]) => re.test(n))?.[1] ?? 'trophy';
}
