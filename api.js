const REQUEST_TIMEOUT_MS = 12000;

const FALLBACK_ERROR = 'Something went wrong. Please try again.';

export class ApiError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.cause = cause;
  }
}

function normalizeRestaurant(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }

  const id = Number(row.id);
  const name = typeof row.name === 'string' ? row.name : '';
  const location = typeof row.location === 'string' ? row.location : '';
  const cuisine = typeof row.cuisine === 'string' ? row.cuisine : '';
  const type = typeof row.type === 'string' ? row.type : '';

  if (!Number.isInteger(id) || id <= 0 || !name) {
    return null;
  }

  const rawAverage = row.avg_rating === null || row.avg_rating === undefined
    ? null
    : Number(row.avg_rating);
  const rawCount = Number(row.rating_count);

  const ratingCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.trunc(rawCount) : 0;
  const avgRating = ratingCount > 0 && Number.isFinite(rawAverage)
    ? Math.round(rawAverage * 10) / 10
    : null;

  return {
    id,
    name,
    location,
    cuisine,
    type,
    avg_rating: avgRating,
    rating_count: ratingCount,
  };
}

function normalizeReview(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }

  const id = Number(row.id);
  const restaurantId = Number(row.restaurant_id);
  const rating = Number(row.rating);
  const createdAt = typeof row.created_at === 'string' ? row.created_at : '';

  if (!Number.isInteger(id) || !Number.isInteger(restaurantId) || !Number.isInteger(rating)) {
    return null;
  }

  if (rating < 1 || rating > 5 || !createdAt) {
    return null;
  }

  return {
    id,
    restaurant_id: restaurantId,
    rating,
    review: typeof row.review === 'string' && row.review.trim() ? row.review : null,
    reviewer: typeof row.reviewer === 'string' && row.reviewer ? row.reviewer : 'Guest customer',
    created_at: createdAt,
  };
}

async function request(path, { method = 'GET', body } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response;

    try {
      response = await fetch(path, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      throw new ApiError(
        'We could not reach the service. Check your connection and try again.',
        { cause: error }
      );
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const message = payload && typeof payload.error === 'string' && payload.error
        ? payload.error
        : FALLBACK_ERROR;
      throw new ApiError(message, { status: response.status });
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getRestaurants() {
  const payload = await request('/api/restaurants');

  if (!Array.isArray(payload)) {
    throw new ApiError('We could not load restaurants right now. Please try again.');
  }

  const restaurants = payload.map(normalizeRestaurant).filter(Boolean);

  if (payload.length > 0 && restaurants.length === 0) {
    throw new ApiError('We could not load restaurants right now. Please try again.');
  }

  return restaurants;
}

export async function getReviews(restaurantId) {
  const payload = await request(
    `/api/reviews?restaurant_id=${encodeURIComponent(restaurantId)}`
  );

  if (!Array.isArray(payload)) {
    throw new ApiError('We could not load the reviews right now. Please try again.');
  }

  return payload.map(normalizeReview).filter(Boolean);
}

export async function postReview({ restaurantId, rating, review }) {
  const payload = await request('/api/reviews', {
    method: 'POST',
    body: {
      restaurant_id: restaurantId,
      rating,
      ...(review ? { review } : {}),
    },
  });

  const created = normalizeReview(payload);

  if (!created) {
    throw new ApiError('Your review could not be saved. Please try again.', { status: 500 });
  }

  return created;
}
