import type { Actor } from '@/services/guard';
import { listHouses } from '@/services/houses';
import { listSports } from '@/services/sports';
import { listAnnouncements } from '@/services/announcements';
import { formatKolkata } from '@/lib/time';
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
  const sports = await listSports(actor, branchId, eventId);
  return (
    <RecordSection
      noun="sport" endpoint={`${api}/sports`} scope={{ branchId, eventId }}
      empty="No sports yet. Add any sport this event runs."
      deleteNote="A sport with matches can’t be deleted until those are removed."
      columns={['Sport', 'Link', 'Rules']}
      fields={[
        { name: 'name', label: 'Sport name', required: true, max: 100 },
        slugField(published, 'the sport page link'),
        { name: 'imageMediaId', label: 'Image (optional)', kind: 'image', when: 'edit' },
        { name: 'description', label: 'Description (optional)', kind: 'textarea', max: 5000 },
        { name: 'rules', label: 'Rules (optional)', kind: 'textarea', max: 20000 },
      ]}
      rows={sports.map((s) => ({
        id: id(s), name: s.name,
        values: { name: s.name, slug: s.slug, description: s.description, rules: s.rules, imageMediaId: s.imageMediaId ? String(s.imageMediaId) : null },
        cells: [<span key="n" className="font-semibold">{s.name}</span>, s.slug, excerpt(s.rules ?? '')],
      }))}
    />
  );
}

export async function AnnouncementsSection({ actor, branchId, eventId, api }: SectionProps) {
  const list = await listAnnouncements(actor, branchId, eventId);
  return (
    <RecordSection
      noun="announcement" endpoint={`${api}/announcements`} scope={{ branchId, eventId }}
      intro={<p className="max-w-prose text-muted-foreground">Shown on the event’s public pages and in its scrolling banner. Give an order number to pin one above the rest; the others show newest first.</p>}
      empty="No announcements yet."
      columns={['Pinned', 'Announcement', 'Updated']}
      fields={[
        { name: 'title', label: 'Title', required: true, max: 200 },
        { name: 'message', label: 'Message', kind: 'textarea', required: true, max: 5000, hint: 'Plain text.' },
        { name: 'displayOrder', label: 'Pin order (optional)', kind: 'number', max: 10000 },
      ]}
      rows={list.map((a) => ({
        id: id(a), name: a.title, values: { title: a.title, message: a.message, displayOrder: a.displayOrder ?? null },
        cells: [
          <span key="o" className="tabular-nums">{a.displayOrder ?? '—'}</span>,
          <div key="t" className="max-w-prose"><p className="font-semibold">{a.title}</p><p className="text-muted-foreground">{excerpt(a.message, 160)}</p></div>,
          <span key="u" className="whitespace-nowrap">{formatKolkata(a.updatedAt as Date)}</span>,
        ],
      }))}
    />
  );
}
