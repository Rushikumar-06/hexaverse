const R = '[REDACTED]';

// ponytail: pattern list, not a parser — extend when an export shows a new leak shape.
const RULES: [RegExp, string][] = [
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s@]+@\S+/gi, R], // URIs with credentials
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, R], // JWTs
  // key, then the rest of the token, then an optional ": value" / "=value" / "Bearer value"
  [/\b(?:set-)?(?:password|passwd|token|secret|authorization|cookie|api[_-]?key)[^\s:=]*(?:["']?\s*[:=]\s*(?:bearer\s+)?\S+)?/gi, R],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, R], // emails
];

/** Strips secrets and personal data from log text before it is archived. */
export const redact = (text: string): string => RULES.reduce((t, [re, to]) => t.replace(re, to), text);
