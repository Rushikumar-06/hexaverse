import Link from 'next/link';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import type { getPublicLookups, parseMatchFilters } from '@/services/public';
import { formatDay, nextDay } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import { Chip, chipClass } from '@/components/fest/Poster';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Filters = Omit<ReturnType<typeof parseMatchFilters>, 'page'>;
export type MatchLayout = 'list' | 'bracket';

const STATUSES: [string, string][] = [['upcoming', 'Upcoming'], ['ongoing', 'Live'], ['completed', 'Done'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];

function Field({ label, name, value, options }: { label: string; name: string; value?: string; options: [string, string][] }) {
  const id = `match-filter-${name}`;
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <select
        id={id}
        name={name}
        defaultValue={value ?? ''}
        className="h-11 w-full min-w-0 rounded-md border border-white/15 bg-raised px-3 text-base font-normal text-white transition-colors hover:border-white/30"
      >
        <option value="">All</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}

/** Build a matches URL from the active filters and layout. */
export function matchHref(action: string, query: Record<string, string | undefined>) {
  const q = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => !!e[1]));
  return q.size ? `${action}?${q}` : action;
}

/**
 * Sport chips, then a plain GET form for the rest: filters live in the URL, so they work without JavaScript
 * and links share them.
 */
export function MatchFilters({ lookups, filters, days, action, view, total }: {
  lookups: Lookups; filters: Filters; days: string[]; action: string; view?: MatchLayout; total: number;
}) {
  const { sport, ...rest } = filters;
  const fields: { name: keyof typeof rest; label: string; options: [string, string][] }[] = [
    { name: 'category', label: 'Category', options: Object.entries(CATEGORIES) },
    { name: 'round', label: 'Round', options: Object.entries(ROUNDS) },
    { name: 'house', label: 'House', options: lookups.houses.map((house) => [String(house._id), house.name]) },
    { name: 'status', label: 'Status', options: STATUSES },
    { name: 'date', label: 'Day', options: days.map((day) => [day, formatDay(day)]) },
  ];
  const active = fields.flatMap(({ name, label, options }) => {
    const value = rest[name];
    return value ? [{ name, label, text: options.find(([key]) => key === value)?.[1] ?? value }] : [];
  });
  const sportName = lookups.sports.find((item) => String(item._id) === sport)?.name;
  const chips = sportName ? [{ name: 'sport', label: 'Sport', text: sportName }, ...active] : active;
  return (
    <div className="grid gap-4">
      <nav aria-label="Sports" className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          <li><Chip href={matchHref(action, { ...rest, view })} active={!sport}>All sports</Chip></li>
          {lookups.sports.map((s) => (
            <li key={String(s._id)}>
              <Chip href={matchHref(action, { ...rest, view, sport: String(s._id) })} active={sport === String(s._id)}>{s.name}</Chip>
            </li>
          ))}
        </ul>
      </nav>
      <details key={matchHref(action, rest)} open={active.length > 0 || undefined} className="group overflow-hidden rounded-lg bg-surface ring-1 ring-white/6">
        <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-bold [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal aria-hidden className="size-4 text-gold" />
          <span className="text-base font-bold">Filter matches</span>
          <ChevronDown aria-hidden className="ml-auto size-5 transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <form method="get" action={action} className="border-t border-white/8 p-4">
          {sport && <input type="hidden" name="sport" value={sport} />}
          {view && <input type="hidden" name="view" value={view} />}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {fields.map((field) => <Field key={field.name} {...field} value={filters[field.name]} />)}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className="tap h-12 rounded-full bg-gold px-6 text-base font-extrabold text-on-gold hover:bg-[#ffd25e]">
              Show matches
            </button>
          </div>
        </form>
      </details>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-base font-bold">{total === 1 ? '1 match' : `${total} matches`}</p>
        {chips.length > 0 && (
          <nav aria-label="Active match filters" className="min-w-0">
            <ul className="flex flex-wrap items-center gap-2">
              {chips.map(({ name, label, text }) => (
                <li key={name} className="min-w-0 max-w-full">
                  <Link href={matchHref(action, { ...filters, view, [name]: undefined })} scroll={false} aria-label={`Remove ${label.toLowerCase()} filter: ${text}`} className={`${chipClass(false)} max-w-full py-2`}>
                    <span className="min-w-0 break-words whitespace-normal">{text}</span><X aria-hidden className="size-4 shrink-0 text-gold" />
                  </Link>
                </li>
              ))}
              {total > 0 && (
                <li><Link href={matchHref(action, { view })} scroll={false} className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-gold hover:underline">Clear filters</Link></li>
              )}
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
}

/** Every calendar day of an event, start to end inclusive. */
export function eventDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end && days.length < 366; d = nextDay(d)) days.push(d);
  return days;
}
