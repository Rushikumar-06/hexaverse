// Occasional authorized admin writes (one points post every ~10 s) to run ALONGSIDE public-browse.js.
// Every write posts +1 to a random house of the first event with reason "k6 load test": use a test event.
import { sleep } from 'k6';
import { THRESHOLDS, firstEventIds, login, postPoints } from './lib.js';

export const options = {
  thresholds: THRESHOLDS,
  scenarios: { writes: { executor: 'constant-vus', vus: 1, duration: __ENV.DURATION || '30m' } },
};

let ids;
export default function run() {
  if (!ids) { login(); ids = firstEventIds(); }
  postPoints(ids);
  sleep(10);
}
