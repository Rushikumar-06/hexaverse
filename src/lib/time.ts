const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/** Calendar date ('YYYY-MM-DD') of an instant in Asia/Kolkata. */
export const toKolkataDate = (d: Date): string => fmt.format(d);

/** First instant of a Kolkata calendar date ('YYYY-MM-DD'). */
export const kolkataStart = (d: string): Date => new Date(`${d}T00:00:00+05:30`);

/** The calendar date after `d`. */
export const nextDay = (d: string): string => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);

const dateTimeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** e.g. "Thu, 11 Dec, 10:00 am" in Kolkata time. */
export const formatKolkata = (d: Date | string): string => dateTimeFmt.format(new Date(d));

/** Kolkata date and 24h time parts, for date/time inputs. */
export const kolkataParts = (d: Date | string) => ({ date: toKolkataDate(new Date(d)), time: timeFmt.format(new Date(d)) });

/** 'YYYY-MM-DD' (Kolkata) → "11 Dec 2026". */
export const formatDay = (d: string): string => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
