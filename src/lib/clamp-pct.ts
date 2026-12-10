/** A bar's fill as a 0–100 percentage; anything non-finite is 0. */
export function clampPct(n: number): number {
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}
