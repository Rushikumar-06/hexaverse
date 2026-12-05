// Local throwaway replica-set MongoDB (transactions need a replica set). Data is in-memory.
// Usage: [DEV_DB_PORT=27117] node scripts/dev-db.mjs  → mongodb://127.0.0.1:27117/?replicaSet=rs0
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const rs = await MongoMemoryReplSet.create({ replSet: { name: 'rs0', count: 1 }, instanceOpts: [{ port: Number(process.env.DEV_DB_PORT ?? 27117) }] });
console.log(rs.getUri('hexaverse'));
process.on('SIGTERM', async () => { await rs.stop(); process.exit(0); });
process.on('SIGINT', async () => { await rs.stop(); process.exit(0); });
