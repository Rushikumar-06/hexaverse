import { expect, test } from 'vitest';
import { podiumSlots } from '@/lib/podium';

const r = (rank: number, name: string, points: number) => ({ rank, name, colour: '#e0344b', points });

test('podium shows the top three in visual order 2, 1, 3, only the steps that exist', () => {
  expect(podiumSlots([]).length).toBe(0);
  expect(podiumSlots([r(1, 'A', 10)]).map((s) => s.place)).toEqual([1]);
  expect(podiumSlots([r(1, 'A', 10), r(2, 'B', 5)]).map((s) => s.place)).toEqual([2, 1]);
  expect(podiumSlots([r(1, 'A', 9), r(2, 'B', 8), r(3, 'C', 7), r(4, 'D', 1)]).map((s) => s.name)).toEqual(['B', 'A', 'C']);
  expect(podiumSlots([r(1, 'A', 0), r(2, 'B', 0), r(3, 'C', 0)]).every((s) => Number.isFinite(s.height))).toBe(true);
  expect(podiumSlots([r(1, 'A', 9), r(2, 'B', 8), r(3, 'C', 7)]).map((s) => s.height)).toEqual([0.72, 1, 0.55]);
});
