import { ObjectId, type Db } from 'mongodb';

// Demonstration data for the public site (synthetic names). Dates are relative to "now" so the
// event is always running today in Asia/Kolkata.
const kolkataDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
const H = 3600_000;

export type PublicSeed = Awaited<ReturnType<typeof seedPublic>>;

/** Branch `slug` with a published ongoing event, a draft event and a completed event; returns ids and slugs. */
export async function seedPublic(db: Db, slug = 'hyderabad', name = 'Hyderabad Campus') {
  const now = new Date();
  const at = (h: number) => new Date(now.getTime() + h * H);
  const stamp = { createdAt: now, updatedAt: now };
  const branchId = new ObjectId();
  await db.collection('branches').insertOne({ _id: branchId, name, slug, description: 'Home of the Hyderabad houses.', logoMediaId: null, deletionState: 'active', guardVersion: 0, ...stamp });

  const event = (over: Record<string, unknown> & { name: string; slug: string }) => ({
    _id: new ObjectId(), branchId, description: '', bannerMediaId: null, rules: '', guidelines: '',
    startDate: kolkataDate(at(-24)), endDate: kolkataDate(at(24)), publicationState: 'published', lifecycleStatus: 'ongoing',
    firstPublishedAt: now as Date | null, pointsSequence: 0, deletionState: 'active', guardVersion: 0, ...stamp, ...over,
  });
  const live = event({
    name: 'Sports Week 2026', slug: 'sports-week-2026',
    description: 'Three days of house-versus-house sport across the campus grounds.\nFinals on the last day.',
    rules: 'Every match is house versus house.\nThe referee decision is final.',
    guidelines: 'Report to your playing area 15 minutes before the start.\nCarry your college ID.',
  });
  const draft = event({ name: 'Secret Draft Cup', slug: 'secret-draft-cup', publicationState: 'draft', firstPublishedAt: null });
  const past = event({ name: 'Monsoon Games 2026', slug: 'monsoon-games-2026', lifecycleStatus: 'completed', startDate: '2026-07-10', endDate: '2026-07-11' });
  await db.collection('events').insertMany([live, draft, past]);

  const scoped = (eventId: ObjectId, o: Record<string, unknown>) => ({ _id: new ObjectId(), branchId, eventId, ...stamp, ...o });
  const houses = [
    ['Agni', 'agni', '#E4572E', 340, 3],
    ['Vayu', 'vayu', '#3A86FF', 310, 4],
    ['Jal', 'jal', '#00A6A6', 310, 5],
    ['Prithvi', 'prithvi', '#8D6E63', 120, 2],
  ].map(([n, s, colour, totalPoints, order]) =>
    scoped(live._id, { name: n, slug: s, colour, description: `${n} house.`, logoMediaId: null, totalPoints, pointsReachedAt: now, pointsReachedOrder: order }),
  );
  await db.collection('houses').insertMany(houses);
  const [agni, vayu, jal, prithvi] = houses.map((h) => h._id);
  const draftHouse = scoped(draft._id, { name: 'Hidden', slug: 'hidden', colour: '#000000', description: '', logoMediaId: null, totalPoints: 0, pointsReachedAt: null, pointsReachedOrder: 0 });
  await db.collection('houses').insertOne(draftHouse);

  const football = scoped(live._id, { name: 'Football', slug: 'football', imageMediaId: null, description: 'Seven-a-side on Ground 2.', rules: 'Two halves of 20 minutes.' });
  const volleyball = scoped(live._id, { name: 'Volleyball', slug: 'volleyball', imageMediaId: null, description: '', rules: '' });
  await db.collection('sports').insertMany([football, volleyball]);
  const men = scoped(live._id, { sportId: football._id, name: 'Men' });
  const women = scoped(live._id, { sportId: football._id, name: 'Women' });
  await db.collection('categories').insertMany([men, women]);
  const final = scoped(live._id, { sportId: football._id, categoryId: men._id, name: 'Final', displayOrder: 2 });
  await db.collection('rounds').insertOne(final);

  const match = (o: Record<string, unknown>) =>
    scoped(live._id, { sportId: football._id, categoryId: null, roundId: null, revision: 0, playingArea: 'Ground 2', house1Score: null, house2Score: null, winnerHouseId: null, status: 'upcoming', ...o });
  const matches = {
    live: match({ categoryId: men._id, roundId: final._id, house1Id: agni, house2Id: vayu, scheduledAt: at(-0.5), status: 'ongoing', house1Score: 2, house2Score: 1 }),
    liveVolley: match({ sportId: volleyball._id, house1Id: jal, house2Id: prithvi, scheduledAt: at(-0.25), status: 'ongoing', house1Score: 18, house2Score: 21, playingArea: 'Court 1' }),
    next: match({ categoryId: women._id, house1Id: jal, house2Id: agni, scheduledAt: at(2) }),
    later: match({ sportId: volleyball._id, house1Id: vayu, house2Id: prithvi, scheduledAt: at(5), playingArea: 'Court 1' }),
    done: match({ sportId: volleyball._id, house1Id: prithvi, house2Id: vayu, scheduledAt: at(-3), status: 'completed', house1Score: 25, house2Score: 19, winnerHouseId: prithvi, playingArea: 'Court 1' }),
    postponed: match({ house1Id: vayu, house2Id: jal, scheduledAt: at(-20), status: 'postponed', playingArea: '' }),
  };
  await db.collection('matches').insertMany(Object.values(matches));
  const otherEventMatch = scoped(draft._id, { sportId: football._id, categoryId: null, roundId: null, revision: 0, house1Id: draftHouse._id, house2Id: draftHouse._id, scheduledAt: now, playingArea: '', house1Score: null, house2Score: null, winnerHouseId: null, status: 'upcoming' });
  await db.collection('matches').insertOne(otherEventMatch);

  await db.collection('announcements').insertMany([
    scoped(live._id, { title: 'Football final moved to Ground 2', message: 'The men’s final now starts on Ground 2.\nSpectators please use the north gate.', displayOrder: null }),
    scoped(live._id, { title: 'Prize ceremony at 5 pm in the auditorium', message: 'All houses please be seated by 4:45 pm.', displayOrder: 1 }),
  ]);

  return {
    branchId, slug, name, live, draft, past, matches, otherEventMatch,
    houses: { agni, vayu, jal, prithvi },
    eventPath: `/branches/${slug}/${live.slug}`,
  };
}

/** Removes everything a seed inserted (specs share one DB). */
export async function unseed(db: Db, branchId: ObjectId) {
  for (const col of await db.collections()) await col.deleteMany(col.collectionName === 'branches' ? { _id: branchId } : { branchId });
}
