import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { contrast } from '@/lib/contrast';

const css = readFileSync('brand/tokens.css', 'utf8');
const tok = (n: string) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`))![1];
const t = { ground: tok('ground'), surface: tok('surface'), raised: tok('raised'), gold: tok('gold'), muted: tok('muted'), danger: tok('danger'), text: tok('text') };

test('palette meets WCAG AA on every surface', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  expect(contrast(t.gold, t.ground)).toBeGreaterThanOrEqual(7);
  expect(contrast(t.ground, t.gold)).toBeGreaterThanOrEqual(7);
  for (const s of [t.ground, t.surface, t.raised]) {
    expect(contrast(t.text, s)).toBeGreaterThanOrEqual(7);
    expect(contrast(t.muted, s)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.danger, s)).toBeGreaterThanOrEqual(4.5);
  }
});
