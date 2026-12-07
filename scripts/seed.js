import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const here = path.dirname(fileURLToPath(import.meta.url));
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is missing. Add it to .env before running this script.');
  process.exit(1);
}

const REVIEWER_NAME = 'Guest customer';
const sql = neon(databaseUrl);

const seed = JSON.parse(await readFile(path.join(here, 'seed-data.json'), 'utf8'));

for (const restaurant of seed.restaurants) {
  await sql`
    INSERT INTO restaurants (id, name, location, cuisine, type)
    VALUES (
      ${restaurant.id},
      ${restaurant.name},
      ${restaurant.location},
      ${restaurant.cuisine},
      ${restaurant.type}
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      location = EXCLUDED.location,
      cuisine = EXCLUDED.cuisine,
      type = EXCLUDED.type
  `;
}

// Keep the serial sequence ahead of the explicitly seeded ids.
await sql`
  SELECT setval(
    pg_get_serial_sequence('restaurants', 'id'),
    GREATEST((SELECT COALESCE(MAX(id), 1) FROM restaurants), 1)
  )
`;

for (const review of seed.reviews) {
  // created_at is unique within the seed file, which makes re-runs safe
  // without adding a constraint that would block real visitors.
  await sql`
    INSERT INTO reviews (restaurant_id, rating, review, reviewer, created_at)
    SELECT
      ${review.restaurant_id},
      ${review.rating},
      ${review.review},
      ${REVIEWER_NAME},
      ${review.created_at}::timestamptz
    WHERE NOT EXISTS (
      SELECT 1
      FROM reviews
      WHERE restaurant_id = ${review.restaurant_id}
        AND created_at = ${review.created_at}::timestamptz
    )
  `;
}

const [restaurantCount] = await sql`SELECT COUNT(*)::int AS count FROM restaurants`;
const [reviewCount] = await sql`SELECT COUNT(*)::int AS count FROM reviews`;

console.log(
  `Seed complete: ${restaurantCount.count} restaurants, ${reviewCount.count} reviews.`
);
