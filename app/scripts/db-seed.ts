import { getDatabase, closeDatabase } from '../src/lib/server/db/client';
import { seedFixtures } from '../tests/fixtures/seed';

const database = getDatabase();
await seedFixtures(database.db);
await closeDatabase();
console.log('synthetic fixtures seeded');
