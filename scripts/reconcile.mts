// Ledger check (restore drill, spec §13): every house's totalPoints must equal the sum of its point transactions.
// Usage: npx tsx --env-file=.env scripts/reconcile.mts [eventId]   (exit 1 on any mismatch)
import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');
const eventId = process.argv[2];
const client = await MongoClient.connect(uri);
const db = client.db();

const match = eventId ? { eventId: new ObjectId(eventId) } : {};
const sums = new Map(
  (await db.collection('pointtransactions').aggregate([{ $match: match }, { $group: { _id: '$houseId', sum: { $sum: '$amount' } } }]).toArray())
    .map((s) => [String(s._id), s.sum as number]),
);
const houses = await db.collection('houses').find(match, { projection: { name: 1, eventId: 1, totalPoints: 1 } }).toArray();

let bad = 0;
for (const h of houses) {
  const sum = sums.get(String(h._id)) ?? 0;
  sums.delete(String(h._id));
  if (sum !== h.totalPoints) {
    bad++;
    console.log(`MISMATCH event ${h.eventId} house ${h._id} (${h.name}): totalPoints ${h.totalPoints}, ledger ${sum}`);
  }
}
for (const [houseId, sum] of sums) {
  bad++;
  console.log(`ORPHAN ledger entries for missing house ${houseId}: ${sum}`);
}
console.log(bad ? `${bad} problem(s) in ${houses.length} houses.` : `OK: ${houses.length} houses match their ledgers.`);
await client.close();
process.exit(bad ? 1 : 0);
