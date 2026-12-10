import { expect, test } from 'vitest';
import { sportIconKey } from '@/lib/sport-icon';

test('maps sport names to icons by keyword, first match wins', () => {
  expect(sportIconKey('Table Tennis')).toBe('table-tennis');
  expect(sportIconKey('TT Singles')).toBe('table-tennis');
  expect(sportIconKey('Lawn Tennis')).toBe('tennis-ball');
  expect(sportIconKey("BASKETBALL (Men's)")).toBe('basketball');
  expect(sportIconKey('Badminton Doubles')).toBe('shuttlecock');
  expect(sportIconKey('Soccer')).toBe('football');
  expect(sportIconKey('BGMI')).toBe('gamepad-2');
  expect(sportIconKey('Cricket Quiz')).toBe('cricket');
  expect(sportIconKey('Kabaddi')).toBe('kabaddi');
  expect(sportIconKey('Tug of War')).toBe('trophy');
  expect(sportIconKey('')).toBe('trophy');
  expect(sportIconKey('Battle')).toBe('trophy');
});
