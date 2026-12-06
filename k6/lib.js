// Shared config. Run against an AUTHORIZED staging deployment only (spec §13.4).
//   BASE_URL=https://staging.example  EVENTS=hyderabad/sports-week-2026,pune/sports-week-2026
//   Writes only: ADMIN_EMAIL / ADMIN_PASSWORD of a test Branch Admin, BRANCH_ID / EVENT_ID of the
//   FIRST event in EVENTS (a test event: every write adds +1 point with reason "k6 load test").
import http from 'k6/http';
import { check } from 'k6';

export const BASE = __ENV.BASE_URL || 'http://localhost:3000';
export const EVENTS = (__ENV.EVENTS || 'bengaluru/sports-week-2026').split(',');
export const THRESHOLDS = { http_req_duration: ['p(95)<1000'], http_req_failed: ['rate<0.01'] };

const SECTIONS = ['', '/matches', '/leaderboard', '/houses', '/sports', '/announcements', '/matches?status=completed', '/matches?status=upcoming'];
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

/** One visitor page view: a random section of a random event (or always the first, for single-event mixes). */
export function visit(single = false) {
  const ev = single ? EVENTS[0] : pick(EVENTS);
  const r = Math.random();
  const path = r < 0.05 ? '/' : r < 0.1 ? `/branches/${ev.split('/')[0]}` : `/branches/${ev}${pick(SECTIONS)}`;
  const res = http.get(BASE + path, { tags: { name: path.replace(/\?.*/, '?…') } });
  check(res, { 'status 200': (x) => x.status === 200 });
}

/** Signs in through Auth.js credentials; the VU's cookie jar keeps the session. */
export function login() {
  const { csrfToken } = http.get(`${BASE}/api/auth/csrf`).json();
  const res = http.post(`${BASE}/api/auth/callback/credentials`, { csrfToken, email: __ENV.ADMIN_EMAIL, password: __ENV.ADMIN_PASSWORD }, { redirects: 0 });
  check(res, { 'login redirect': (x) => x.status === 302 || x.status === 303 });
}

/** Admin API call (same-origin header is required for writes). */
export const adminApi = (method, path, body) =>
  http.request(method, BASE + path, body && JSON.stringify(body), { headers: { 'content-type': 'application/json', origin: BASE }, tags: { name: `admin ${method}` } });

/** BRANCH_ID / EVENT_ID of the write target (from the admin URL, /admin/events/<EVENT_ID>), plus its houses. */
export function firstEventIds() {
  const branchId = __ENV.BRANCH_ID, eventId = __ENV.EVENT_ID;
  if (!branchId || !eventId) throw new Error('Set BRANCH_ID and EVENT_ID for writes');
  const houses = adminApi('GET', `/api/admin/branches/${branchId}/events/${eventId}/houses`).json();
  return { branchId, eventId, houseIds: houses.map((h) => h._id) };
}

export function postPoints(ids) {
  const res = adminApi('POST', `/api/admin/branches/${ids.branchId}/events/${ids.eventId}/points`, {
    houseId: pick(ids.houseIds), amount: 1, reason: 'k6 load test', requestId: `k6-${__VU}-${__ITER}-${Date.now()}`,
  });
  check(res, { 'points 200': (x) => x.status === 200 });
}
