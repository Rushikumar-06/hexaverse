import { expect, test } from 'vitest';
import { redact } from '@/lib/redact';

test('removes secrets and emails, keeps the rest', () => {
  const out = redact('password=abc a@b.com login ok');
  expect(out).not.toContain('abc');
  expect(out).not.toContain('a@b.com');
  expect(out).toContain('login ok');
});

test('header and key: value forms', () => {
  for (const line of ['Authorization: Bearer xyz123', 'cookie: authjs.session-token=s3cr3t', 'password: hunter2', '"token":"t0k"', 'set-cookie=abc.def']) {
    const out = redact(line);
    for (const s of ['xyz123', 's3cr3t', 'hunter2', 't0k', 'abc.def']) expect(out, line).not.toContain(s);
  }
});

test('connection strings and JWTs', () => {
  const out = redact('mongodb+srv://user:pw@cluster0.x.net/db eyJhbGciOi.eyJzdWIiOi.c2lnbmF0dXJl done');
  expect(out).not.toMatch(/user:pw|eyJ/);
  expect(out).toContain('done');
});
