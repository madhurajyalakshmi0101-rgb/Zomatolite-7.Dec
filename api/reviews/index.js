import { getDb } from '../../lib/db.js';

const REVIEWER_NAME = 'Guest customer';
const MAX_REVIEW_LENGTH = 500;

const LOAD_ERROR = 'We could not load reviews right now. Please try again.';
const SAVE_ERROR = 'Your review could not be saved. Please try again.';

function parseId(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function cleanReviewText(value) {
  if (value === undefined || value === null) {
    return { text: null };
  }

  if (typeof value !== 'string') {
    return { error: 'Review text must be plain text.' };
  }

  const text = value.replace(/\s+/g, ' ').trim();

  if (!text) {
    return { text: null };
  }

  if (text.length > MAX_REVIEW_LENGTH) {
    return { error: `Review must be ${MAX_REVIEW_LENGTH} characters or fewer.` };
  }

  return { text };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }

  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function listReviews(req, res) {
  const restaurantId = parseId(req.query.restaurant_id);

  if (!restaurantId) {
    return res.status(400).json({ error: 'Please choose a valid restaurant.' });
  }

  try {
    const sql = getDb();

    const restaurant = await sql`
      SELECT id FROM restaurants WHERE id = ${restaurantId} LIMIT 1
    `;

    if (restaurant.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found.' });
    }

    const reviews = await sql`
      SELECT id, restaurant_id, rating, review, reviewer, created_at
      FROM reviews
      WHERE restaurant_id = ${restaurantId}
      ORDER BY created_at DESC, id DESC
    `;

    return res.status(200).json(reviews);
  } catch (error) {
    console.error('GET /api/reviews failed:', error?.message || error);
    return res.status(500).json({ error: LOAD_ERROR });
  }
}

async function createReview(req, res) {
  let body;

  try {
    body = await readBody(req);
  } catch {
    body = null;
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Please check your review and try again.' });
  }

  const restaurantId = parseId(body.restaurant_id);

  if (!restaurantId) {
    return res.status(400).json({ error: 'Please choose a valid restaurant.' });
  }

  const rating = body.rating;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Please select a rating.' });
  }

  const clean = cleanReviewText(body.review);

  if (clean.error) {
    return res.status(400).json({ error: clean.error });
  }

  try {
    const sql = getDb();

    const restaurant = await sql`
      SELECT id FROM restaurants WHERE id = ${restaurantId} LIMIT 1
    `;

    if (restaurant.length === 0) {
      return res.status(400).json({ error: 'Restaurant not found.' });
    }

    const inserted = await sql`
      INSERT INTO reviews (restaurant_id, rating, review, reviewer)
      VALUES (${restaurantId}, ${rating}, ${clean.text}, ${REVIEWER_NAME})
      RETURNING id, restaurant_id, rating, review, reviewer, created_at
    `;

    return res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('POST /api/reviews failed:', error?.message || error);
    return res.status(500).json({ error: SAVE_ERROR });
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    return listReviews(req, res);
  }

  if (req.method === 'POST') {
    return createReview(req, res);
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
