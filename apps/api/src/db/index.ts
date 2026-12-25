import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://rada@localhost:5432/si_imut_v2';

const client = postgres(connectionString, {
  max: 10,
});

export const db = drizzle(client, { schema });
export * from './schema';
