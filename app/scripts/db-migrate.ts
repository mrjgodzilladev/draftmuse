import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { getDatabase, closeDatabase } from '../src/lib/server/db/client';

const folder = fileURLToPath(new URL('../drizzle', import.meta.url));
const database = getDatabase();
await migrate(database.db, { migrationsFolder: folder });
await closeDatabase();
console.log('migrations applied');
