import { getDb } from '../../lib/db.js';

const LOAD_ERROR = 'We could not load restaurants right now. Please try again.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const sql = getDb();

    const restaurants = await sql`
      SELECT
        r.id,
        r.name,
        r.location,
        r.cuisine,
        r.type,
        ROUND(AVG(rv.rating)::numeric, 1)::float8 AS avg_rating,
        COUNT(rv.id)::int AS rating_count
      FROM restaurants r
      LEFT JOIN reviews rv ON rv.restaurant_id = r.id
      GROUP BY r.id, r.name, r.location, r.cuisine, r.type
      ORDER BY r.name ASC
    `;

    return res.status(200).json(restaurants);
  } catch (error) {
    console.error('GET /api/restaurants failed:', error?.message || error);
    return res.status(500).json({ error: LOAD_ERROR });
  }
}
