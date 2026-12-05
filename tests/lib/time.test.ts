import { expect, test } from 'vitest';
import { toKolkataDate } from '@/lib/time';

test('UTC evening rolls to next Kolkata date', () => {
  expect(toKolkataDate(new Date('2026-03-01T19:00:00Z'))).toBe('2026-03-02');
  expect(toKolkataDate(new Date('2026-03-01T18:29:59Z'))).toBe('2026-03-01');
});

test('kolkataParts and formatDay', async () => {
  const { kolkataParts, formatDay } = await import('@/lib/time');
  expect(kolkataParts('2026-12-11T18:45:00Z')).toEqual({ date: '2026-12-12', time: '00:15' });
  expect(formatDay('2026-12-10')).toBe('10 Dec 2026');
});
