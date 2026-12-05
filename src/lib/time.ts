const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/** Calendar date ('YYYY-MM-DD') of an instant in Asia/Kolkata. */
export const toKolkataDate = (d: Date): string => fmt.format(d);
