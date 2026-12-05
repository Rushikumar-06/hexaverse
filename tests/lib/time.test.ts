import { expect, test } from 'vitest';
import { toKolkataDate } from '@/lib/time';

test('UTC evening rolls to next Kolkata date', () => {
  expect(toKolkataDate(new Date('2026-03-01T19:00:00Z'))).toBe('2026-03-02');
  expect(toKolkataDate(new Date('2026-03-01T18:29:59Z'))).toBe('2026-03-01');
});
