// Ramp 50 → 100 → 350 (hold 10m) → 500 (hold 10m), one page view per ~15 s per visitor.
// MIX=single puts every visitor on the first event; default spreads them across EVENTS.
import { sleep } from 'k6';
import { THRESHOLDS, visit } from './lib.js';

export const options = {
  thresholds: THRESHOLDS,
  stages: [
    { duration: '2m', target: 50 }, { duration: '2m', target: 100 },
    { duration: '3m', target: 350 }, { duration: '10m', target: 350 },
    { duration: '2m', target: 500 }, { duration: '10m', target: 500 },
    { duration: '2m', target: 0 },
  ],
};

export default function run() {
  visit(__ENV.MIX === 'single');
  sleep(10 + Math.random() * 10); // think time averaging 15 s
}
