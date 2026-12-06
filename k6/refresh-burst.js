// An admin posts points, then 350 visitors refresh the leaderboard at the same moment (cold cache after purge).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, EVENTS, THRESHOLDS, firstEventIds, login, postPoints } from './lib.js';

const VISITORS = Number(__ENV.VUS || 350);
export const options = {
  thresholds: THRESHOLDS,
  scenarios: { burst: { executor: 'per-vu-iterations', vus: VISITORS, iterations: 1, maxDuration: '2m' } },
};

export function setup() {
  login();
  postPoints(firstEventIds()); // purges the event's cache
}

export default function run() {
  const res = http.get(`${BASE}/branches/${EVENTS[0]}/leaderboard`, { tags: { name: 'leaderboard burst' } });
  check(res, { 'status 200': (x) => x.status === 200 });
}
