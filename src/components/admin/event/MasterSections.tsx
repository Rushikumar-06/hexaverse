import type { Actor } from '@/services/guard';
import { listHouses } from '@/services/houses';
import { listSports } from '@/services/sports';
import { HouseName } from './bits';
import { RecordSection, type Field } from './RecordSection';

export type SectionProps = { actor: Actor; branchId: string; eventId: string; api: string; published: boolean };

const id = (d: { _id: unknown }) => String(d._id);
const slugField = (published: boolean, path: string): Field =>
  published
    ? { name: 'slug', label: 'Public link', when: 'frozen', hint: 'Fixed: the event has been published, so links may already be shared.' }
    : { name: 'slug', label: 'Public link', kind: 'slug', required: true, hint: `Part of ${path}. Fixed once the event is first published.` };
// Distinct starting colours for new houses; admins pick the real house colour.
const SUGGESTED = ['#155EEF', '#B5179E', '#6A3DF0', '#0B2545', '#5B9BFF', '#F38BE0'];
const fixtureCount = (n: number) => (n < 2 || n > 8 ? 'no' : n === 2 ? 1 : n === 3 ? 3 : n + 2);
const excerpt = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export async function HousesSection({ actor, branchId, eventId, api, published }: SectionProps) {
  const houses = await listHouses(actor, branchId, eventId);
  return (
    <RecordSection
      noun="house" endpoint={`${api}/houses`} scope={{ branchId, eventId }}
      empty="No houses yet. Every match needs two houses, so add them first."
      deleteNote="Houses in matches or with points history can’t be deleted."
      columns={['House', 'Link', 'Points', 'About']}
      fields={[
        { name: 'name', label: 'House name', required: true, max: 100 },
        slugField(published, 'the house page link'),
        { name: 'colour', label: 'Colour', kind: 'colour', required: true, initial: SUGGESTED[houses.length % SUGGESTED.length], hint: 'Shown beside the name; the name is always shown too.' },
        { name: 'logoMediaId', label: 'Logo (optional)', kind: 'image' },
        { name: 'description', label: 'Description (optional)', kind: 'textarea', max: 2000 },
      ]}
      rows={houses.map((h) => ({
        id: id(h), name: h.name,
        values: { name: h.name, slug: h.slug, colour: h.colour, description: h.description, logoMediaId: h.logoMediaId ? String(h.logoMediaId) : null },
        cells: [<HouseName key="n" name={h.name} colour={h.colour} />, h.slug, <span key="p" className="tabular-nums">{h.totalPoints}</span>, excerpt(h.description ?? '')],
      }))}
    />
  );
}

export async function SportsSection({ actor, branchId, eventId, api, published }: SectionProps) {
  const [sports, houses] = await Promise.all([listSports(actor, branchId, eventId), listHouses(actor, branchId, eventId).then((h) => h.length)]);
  return (
    <RecordSection
      noun="sport" endpoint={`${api}/sports`} scope={{ branchId, eventId }}
      empty="No sports yet. Add any sport this event runs."
      deleteNote="Its auto fixtures go with it. A sport with hand-made or played matches can’t be deleted until those are removed."
      columns={['Sport', 'Link', 'Format', 'About']}
      fields={[
        { name: 'name', label: 'Sport name', required: true, max: 100 },
        slugField(published, 'the sport page link'),
        { name: 'sportType', label: 'Sport type', kind: 'select', required: true, initial: 'outdoor', options: [{ value: 'outdoor', label: 'Outdoor' }, { value: 'indoor', label: 'Indoor' }] },
        { name: 'participation', label: 'Participation', kind: 'select', required: true, initial: 'team', options: [{ value: 'team', label: 'Team' }, { value: 'solo', label: 'Solo' }], hint: 'Final points (winner / runner-up): outdoor team 7 / 5, solo 5 / 3; indoor team 5 / 3, solo 3 / 1.' },
        { name: 'categories', label: 'Category (optional)', kind: 'select', options: [{ value: 'mens', label: "Men's" }, { value: 'womens', label: "Women's" }, { value: 'both', label: "Men's and Women's" }] },
        { name: 'autoFixtures', label: 'Auto fixtures', kind: 'checkbox', hint: `Creates every match for each category (${houses} houses → ${fixtureCount(houses)} matches). Winners move on automatically and the final posts points.` },
        { name: 'fixturesDate', label: 'Fixtures date (optional)', kind: 'date', showIf: 'autoFixtures', hint: 'Day the fixture matches are put on. Empty = the event’s first day. Changing it moves every fixture match that hasn’t started yet.' },
        { name: 'rebuild', label: 'Rebuild fixtures for the current houses', kind: 'checkbox', when: 'edit', hint: 'Only while no fixture match has started. House choices in the fixtures are cleared.' },
        { name: 'imageMediaId', label: 'Image (optional)', kind: 'image', when: 'edit' },
        { name: 'description', label: 'Description (optional)', kind: 'textarea', max: 5000 },
      ]}
      rows={sports.map((s) => ({
        id: id(s), name: s.name,
        values: {
          name: s.name, slug: s.slug, description: s.description, imageMediaId: s.imageMediaId ? String(s.imageMediaId) : null,
          sportType: s.sportType ?? 'outdoor', participation: s.participation ?? 'team', categories: s.categories ?? null, autoFixtures: String(!!s.autoFixtures), fixturesDate: s.fixturesDate ?? null,
        },
        cells: [
          <span key="n" className="font-semibold">{s.name}</span>, s.slug,
          [s.sportType === 'indoor' ? 'Indoor' : 'Outdoor', s.participation === 'solo' ? 'Solo' : 'Team', s.categories && { mens: "Men's", womens: "Women's", both: "Men's & Women's" }[s.categories], s.autoFixtures && 'Auto fixtures'].filter(Boolean).join(' · '),
          excerpt(s.description ?? ''),
        ],
      }))}
    />
  );
}
