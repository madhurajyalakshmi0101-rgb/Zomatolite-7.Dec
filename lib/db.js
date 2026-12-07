import { neon } from '@neondatabase/serverless';

let client = null;

/**
 * Lazily creates the Neon HTTP client. The connection string is read only
 * from the environment, never from source code.
 */
export function getDb() {
  if (client) {
    return client;
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    const error = new Error('DATABASE_URL is not configured');
    error.code = 'MISSING_DATABASE_URL';
    throw error;
  }

  client = neon(databaseUrl);
  return client;
}
