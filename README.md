# Zomato Lite

**Find a restaurant. Read the truth. Share yours.**

A full-stack, anonymous restaurant ratings and reviews app. Search by restaurant name,
cuisine or location, read a restaurant's overall rating and every review, and post a
rating of your own — no account, no ordering.

Built to the **Zomato Lite PRD v2.0** with plain HTML, CSS and vanilla JavaScript on the
frontend, Vercel serverless functions on the backend, and Neon Postgres for shared data.

- **Live app:** https://zomatolite-7-dec.vercel.app
- **Repository:** https://github.com/madhurajyalakshmi0101-rgb/Zomatolite-7.Dec

> This is a learning project inspired by Zomato's design. It is not an official Zomato
> product and has no affiliation with Zomato.

---

## Features

- **Search** by restaurant name, cuisine or location (case-insensitive, partial match).
- **Results list** when several restaurants match, sorted by rating (highest first),
  with unrated restaurants last and alphabetical tie-breaking.
- **Restaurant view** with location, cuisine, type, overall rating, one-word rating
  label, rating count and the full review list newest-first.
- **Latest review highlight** above the list, never duplicated below.
- **Post a review** as “Guest customer” with a 1–5 star rating and an optional
  500-character review. Keyboard-accessible star selector, character counter and
  double-submit protection.
- **Shared data** — reviews are stored in Neon Postgres and visible to every visitor.
- **Graceful states** for loading, empty results, unknown restaurants, failed loads and
  failed saves, each with a retry path. User text is always rendered as plain text.
- **Responsive, accessible UI** with visible focus states, 44px+ tap targets and no
  horizontal overflow on desktop, tablet or mobile.
- **Editorial dining-guide design** with real food photography, a self-hosted variable
  font, skeletons, illustrated empty states and reduced-motion support.

## Design

The interface is an “editorial dining guide”: a warm ivory canvas, a restrained Zomato-red
accent, heavy geometric headings paired with a Georgia italic phrase, and food photography
that carries the page. Every restaurant is matched to a cuisine photo (Indian, Italian,
Chinese, South Indian, café, or a general dining fallback) in the frontend, so adding a
restaurant to the database needs no image work.

- **Imagery** — WebP covers and thumbnails, lazy-loaded below the fold, with width/height
  attributes reserved to prevent layout shift. Decorative images use empty `alt` text so
  screen readers are not interrupted; the restaurant's data carries the meaning.
- **Hierarchy** — split hero with a live search, cuisine “chips” with photos, image-first
  result cards, a cover-led restaurant page and a two-column review composer with tips.
- **States** — shimmering skeletons while data loads, custom SVG illustrations for empty
  and error states, and a sticky “Write a review” bar on phones.
- **Motion** — short fade-and-rise page transitions, disabled automatically under
  `prefers-reduced-motion`.
- **Accessibility** — keyboard-operable star selector with a live rating caption, visible
  focus rings, skip link, labelled landmarks, and text that meets WCAG AA contrast.

### Credits

- **Photography** from [Unsplash](https://unsplash.com) under the Unsplash License
  (free to use; attribution appreciated):
  [hero spread](https://images.unsplash.com/photo-1504674900247-0877df9cc836),
  [Indian](https://images.unsplash.com/photo-1631452180519-c014fe946bc7),
  [Italian](https://images.unsplash.com/photo-1551183053-bf91a1d81141),
  [Chinese](https://images.unsplash.com/photo-1585032226651-759b368d7246),
  [South Indian](https://images.unsplash.com/photo-1589301760014-d929f3979dbc),
  [café](https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb),
  [dining room](https://images.unsplash.com/photo-1517248135467-4c7edcad34c4).
  Images were cropped and converted to WebP for this project.
- **Typeface** [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) by
  Tokotype, SIL Open Font License 1.1, self-hosted as a variable WOFF2.
- **Accent type** Georgia, available system-wide.

## Tech stack

| Layer     | Choice                                                        |
| --------- | ------------------------------------------------------------- |
| Frontend  | HTML, CSS, vanilla JavaScript, hash routing                   |
| Backend   | Vercel serverless functions (Node), `@neondatabase/serverless` |
| Database  | Neon Postgres                                                  |
| Hosting   | Vercel                                                         |
| Source    | GitHub                                                         |

## Project structure

```text
.
├── index.html              # App shell
├── styles.css              # All styling and responsive breakpoints
├── app.js                  # Views, hash router and UI behaviour
├── api.js                  # Frontend data-access layer (fetch + normalisation)
├── lib/
│   └── db.js               # Neon client, reads DATABASE_URL from the environment
├── api/
│   ├── restaurants/
│   │   └── index.js        # GET /api/restaurants
│   └── reviews/
│       └── index.js        # GET /api/reviews, POST /api/reviews
├── scripts/
│   ├── schema.sql          # Idempotent schema
│   ├── setup.js            # Applies schema.sql
│   ├── seed-data.json      # Sample restaurants and reviews
│   ├── seed.js             # Idempotent seed script
│   └── dev-server.js       # Local static + API server for development
├── assets/
│   ├── img/                # WebP cuisine covers and thumbnails
│   └── fonts/              # Self-hosted Plus Jakarta Sans variable WOFF2
├── .env.example            # Empty template committed to GitHub
├── vercel.json             # Vercel function configuration
└── package.json
```

## Local setup

Requirements: Node.js 22+ and a Neon Postgres database.

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in `.env`:

```env
DATABASE_URL=postgresql://...   # Neon connection string
GITHUB_TOKEN=                   # optional, local pushes only
VERCEL_TOKEN=                   # optional, local deploys only
```

Create the schema and load the sample data (safe to re-run):

```bash
npm run db:setup
```

Start the local server:

```bash
npm run dev
# http://127.0.0.1:3000
```

`scripts/dev-server.js` serves the static frontend and runs the exact same API handlers
as Vercel. (It exists because `vercel dev` can be blocked by Windows symlink permissions
in some environments; `vercel dev` also works where symlinks are allowed.)

### Environment variables

| Name           | Used by                        | Committed? |
| -------------- | ------------------------------ | ---------- |
| `DATABASE_URL` | Serverless API functions       | No         |
| `GITHUB_TOKEN` | Local GitHub push only         | No         |
| `VERCEL_TOKEN` | Local Vercel deploy only       | No         |

`.env` is listed in `.gitignore`. On Vercel, `DATABASE_URL` is stored as an encrypted
project environment variable and never reaches the browser. `GITHUB_TOKEN` and
`VERCEL_TOKEN` are never used by the deployed app.

## Database

Two tables, created by `scripts/schema.sql`:

**restaurants** — `id`, `name`, `location`, `cuisine`, `type`

**reviews** — `id`, `restaurant_id` (FK), `rating` (1–5), `review` (nullable, ≤500
characters), `reviewer` (always “Guest customer”), `created_at`

Ratings are never stored. `GET /api/restaurants` computes the rounded average and count
from reviews, and the restaurant view recomputes them from the fetched reviews.

Adding a restaurant requires only a database row (or a new entry in
`scripts/seed-data.json` followed by `npm run db:seed`). No frontend code changes.

The seed script is idempotent: it upserts the five restaurants by id and inserts each
sample review only if its seed timestamp is not already present.

## API

All responses are JSON, `Cache-Control: no-store`, and all SQL uses parameterised
queries.

| Method | Path                                  | Purpose                                                        |
| ------ | ------------------------------------- | -------------------------------------------------------------- |
| GET    | `/api/restaurants`                    | All restaurants with computed `avg_rating` and `rating_count`  |
| GET    | `/api/reviews?restaurant_id=<id>`     | All reviews for one restaurant, newest first                   |
| POST   | `/api/reviews`                        | Create a review; body `{ restaurant_id, rating, review? }`     |

Validation on the server:

- `restaurant_id` must be a positive integer and the restaurant must exist.
- `rating` must be an integer from 1 to 5.
- `review` is optional, trimmed and whitespace-collapsed, and limited to 500 characters.
- `reviewer` is always set to “Guest customer”; any client-supplied value is ignored.
- Failures return a plain-language `{ "error": "..." }` message with status 400/404/500.

## Deployment

1. Push the repository to GitHub (`.env` is ignored).
2. Import the repo into Vercel, or deploy with the Vercel CLI.
3. Add the production environment variable:

   ```env
   DATABASE_URL=postgresql://...
   ```

4. Deploy:

   ```bash
   npx vercel --prod
   ```

The API functions and static frontend are deployed together. There is no build step.

## Security and privacy

- No sign-in, accounts, tracking or personal data. Reviews store only the fixed name
  “Guest customer”, the rating, optional text and a database timestamp.
- All user text is rendered with `textContent`; HTML/script is displayed as text and
  never executed.
- SQL is parameterised; the connection string comes only from `DATABASE_URL`.
- No secrets are present in the repository or shipped to the browser.
- Error messages shown to users contain no stack traces, SQL or connection details.

## Requirement checklist

Tested against the PRD acceptance criteria with a real Neon database, automated API
checks, and end-to-end browser tests at 390px, 768px and 1280px widths.

### FR-01 — Initialisation and data loading

- [x] Restaurants and reviews come only from the API; nothing is hardcoded in the UI.
- [x] `GET /api/restaurants` runs on launch; `GET /api/reviews?restaurant_id=` runs when
      a restaurant opens.
- [x] Loading feedback appears immediately (verified with a delayed API response).
- [x] A failed load shows a plain-language error with a working Retry action.
- [x] Initial view shows the search field, no selected restaurant, and the prompt
      “Search by restaurant, cuisine or location”.

### FR-02 — Search

- [x] Matches name, cuisine and location, case-insensitively and partially.
- [x] Leading/trailing spaces are ignored; empty searches are blocked with a message.
- [x] Search works via button and Enter; repeated searches need no refresh.
- [x] One match opens directly; multiple matches show the list; none shows
      “No restaurants found” with a suggestion.
- [x] The input keeps the searched term, including after returning from a restaurant.

### FR-03 — Results list

- [x] Each item shows name, location, cuisine, rating or “No ratings yet”.
- [x] Clicking or pressing Enter on an item opens the restaurant (native links).
- [x] Match count is shown. Sort: rating highest first, unrated last, ties alphabetical.

### FR-04 — Restaurant view

- [x] Name, location, cuisine and type all come from the API.
- [x] Overall rating, rating count and one-word label are displayed.
- [x] Latest review is visually highlighted and is not repeated in the list.
- [x] Full review list is newest first; empty state offers “Write a review”.
- [x] Every component updates when switching restaurants.
- [x] On mobile the Write a review action is always reachable in a sticky bar.

### FR-05 — Rating calculation and labels

- [x] Average is calculated from reviews, rounded to one decimal and never stored.
- [x] Verified `5.0` → Excellent, `4.5` → Excellent, `4.4` → Very Good,
      `3.7` → Good, `2.5` → Average, `2.0` → Average, `1.9` → Poor,
      no reviews → “No ratings yet”.
- [x] Rating, label and count update immediately after posting.

### FR-06 — Reviews

- [x] Reviewer is always “Guest customer”; stars, optional text and date are shown.
- [x] Newest first; the latest review is highlighted above the remaining list.
- [x] Rating-only reviews show stars and date without an empty text block.
- [x] `<script>alert(1)</script>` is displayed as literal text and does not execute
      (verified in the browser; no dialog and no console error).
- [x] The full list loads without pagination and scrolls with the page.

### FR-07 — Write a review

- [x] Shows the restaurant name read-only.
- [x] Star rating is mandatory, 1–5, and supports mouse, touch/keyboard arrows and
      Enter/Space.
- [x] Review text is optional and limited to 500 characters with a live counter.
- [x] `POST /api/reviews` creates the review; validation errors are plain language.
- [x] Missing rating shows “Please select a rating” and does not submit.
- [x] Reviewer is saved as “Guest customer”; no name field exists.
- [x] Success returns to the restaurant view with a confirmation toast and refreshed
      rating, label, count, latest review and list.
- [x] Cancel returns without saving.
- [x] Unknown restaurant ids show “Restaurant not found” with a link to search.
- [x] Reviews cannot be edited or deleted in the app.
- [x] Post is disabled while the request is in flight.
- [x] A simulated save failure shows the required message, keeps the typed text and
      rating, and Retry successfully posts afterwards.

### FR-08 — Spam control

- [x] No cooldowns, duplicate checks, CAPTCHA, rate limiting or profanity filter.

### FR-09 — Persistence

- [x] Restaurants and reviews live in Neon Postgres; API is the single source of truth.
- [x] Reviews posted by one visitor persist and are visible after reload.
- [x] Seed script is safe to re-run: two consecutive runs kept 5 restaurants and
      9 reviews with no duplicates.
- [x] Review ids are generated by the database.
- [x] No names, IPs or device identifiers are stored.

### FR-10 / FR-11 / FR-12 — Errors, responsiveness, visual design

- [x] Empty search, no match, unknown id, API/database failure, missing rating,
      over-length text, save failure and slow load all have defined feedback.
- [x] No blank pages; no technical details are shown to users.
- [x] Tested at 390px (mobile), 768px (tablet) and 1280px (desktop): single-column
      mobile, 44px+ targets, sticky review CTA, no horizontal overflow.
- [x] Zomato-inspired red palette (`#E23744`), green rating badges and a consistent
      editorial system: warm ivory surfaces, food photography, serif display accents and
      matching rating badges/stars across all views.
- [x] Lighthouse: **100 Accessibility, 100 Best Practices, 100 SEO** on the search,
      restaurant and review pages; **97/99 Performance** (mobile/desktop).

### Non-functional

- [x] Search runs on the already-loaded restaurant list and feels instant.
- [x] Data-access layer (`api.js`) is separate from UI code (`app.js`).
- [x] HTML, CSS and JavaScript are separate files; seed data is separate JSON.
- [x] Parameterised SQL; user text rendered safely; secrets only in environment variables.
- [x] Modern Chrome, Edge, Firefox and Safari compatible.

## Out of scope (per PRD)

Ordering, cart, payments, delivery, accounts, profiles, spam control, editing/deleting
reviews, restaurant CRUD from the UI, dish search, user-uploaded photos, likes, replies,
reporting, maps, moderation, admin dashboards and notifications. The food photography in
this project is fixed decorative artwork mapped by cuisine; visitors cannot upload images.
