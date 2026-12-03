import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

let instance;
function getDb() {
  instance ??= drizzle({ client: neon(process.env.DATABASE_URL) });
  return instance;
}

// Create the client on first query, not at import: `next build` imports every
// route module and must not need DATABASE_URL.
export const db = new Proxy({}, { get: (_, prop) => getDb()[prop] });
