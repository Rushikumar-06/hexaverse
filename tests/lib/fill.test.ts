import { expect, test } from 'vitest';
import { clampPct } from '@/lib/clamp-pct';

test('clampPct keeps bar widths in 0–100 and never NaN', () => {
  expect(clampPct(NaN)).toBe(0);
  expect(clampPct(-5)).toBe(0);
  expect(clampPct(140)).toBe(100);
  expect(clampPct(42.4)).toBe(42.4);
});
