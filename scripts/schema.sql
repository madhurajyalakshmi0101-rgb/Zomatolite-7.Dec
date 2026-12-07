-- Zomato Lite schema (Neon Postgres).
-- Safe to run repeatedly: every statement is idempotent.

CREATE TABLE IF NOT EXISTS restaurants (
  id serial PRIMARY KEY,
  name text NOT NULL,
  location text NOT NULL,
  cuisine text NOT NULL,
  type text NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id serial PRIMARY KEY,
  restaurant_id integer NOT NULL REFERENCES restaurants (id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review text CHECK (review IS NULL OR char_length(review) <= 500),
  reviewer text NOT NULL DEFAULT 'Guest customer',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reviews_restaurant_created_at_idx
  ON reviews (restaurant_id, created_at DESC);
