const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/** Calendar date ('YYYY-MM-DD') of an instant in Asia/Kolkata. */
export const toKolkataDate = (d: Date): string => fmt.format(d);

/** First instant of a Kolkata calendar date ('YYYY-MM-DD'). */
export const kolkataStart = (d: string): Date => new Date(`${d}T00:00:00+05:30`);

/** The calendar date after `d`. */
export const nextDay = (d: string): string => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
