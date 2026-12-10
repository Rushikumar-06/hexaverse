import { expect, test } from 'vitest';
import { can3D } from '@/lib/can3d';

test('3D only on capable, motion-friendly devices', () => {
  const ok = { reducedMotion: false, webgl: true, cores: 8, memoryGB: 8 };
  expect(can3D(ok)).toBe(true);
  expect(can3D({ ...ok, webgl: false })).toBe(false);
  expect(can3D({ ...ok, reducedMotion: true })).toBe(false);
  expect(can3D({ ...ok, saveData: true })).toBe(false);
  expect(can3D({ ...ok, cores: 2 })).toBe(false);
  expect(can3D({ ...ok, memoryGB: 2 })).toBe(false);
  expect(can3D({ reducedMotion: false, webgl: true })).toBe(true); // Safari: no cores/memory info
});
