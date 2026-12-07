import { ApiError, getRestaurants, getReviews, postReview } from './api.js';

const app = document.getElementById('app');
const toastRegion = document.getElementById('toast-region');

const DEFAULT_LOAD_ERROR = 'We could not load the app right now. Please try again.';
const DEFAULT_REVIEW_ERROR = 'We could not load the reviews right now. Please try again.';
const SAVE_ERROR = 'Your review could not be saved. Please try again.';
const MAX_REVIEW_LENGTH = 500;

const state = {
  restaurants: [],
  status: 'idle', // idle | loading | ready | error
  loadError: null,
  loadPromise: null,
  lastQuery: '',
  lastResults: null,
  flash: null,
  routeToken: 0,
};

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  pin: '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
  bowl: '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 7c0-1.2 1-1.6 1-2.8M13 7c0-1.2 1-1.6 1-2.8"/>',
  store: '<path d="M4 10h16v10H4z"/><path d="M3 10l2-6h14l2 6"/><path d="M9 20v-5h6v5"/>',
  star: '<path d="m12 2.7 2.9 5.8 6.4.9-4.6 4.5 1.1 6.4-5.8-3.1-5.8 3.1 1.1-6.4L2.7 9.4l6.4-.9L12 2.7Z" fill="currentColor" stroke="none"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  alert: '<path d="M12 8v5"/><path d="M12 17h.01"/><path d="M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
  spark: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.4 6.3"/><path d="M20 5v6h-6"/>',
  utensils: '<path d="M7 3v8"/><path d="M4 3v5a3 3 0 0 0 6 0V3"/><path d="M7 11v10"/><path d="M17 3c-1.7 1.5-2.5 3.7-2.5 6 0 2 .8 3 2.5 3s2.5-1 2.5-3c0-2.3-.8-4.5-2.5-6Z"/><path d="M17 12v9"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 5-5 2.2 2.2-5 5-2.2Z"/>',
};

const CUISINE_MEDIA = [
  {
    key: 'south-indian',
    label: 'South Indian',
    query: 'south indian',
    tokens: ['south indian', 'south-indian', 'dosa', 'idli'],
    src: 'assets/img/south-indian.webp',
    thumb: 'assets/img/south-indian-thumb.webp',
  },
  {
    key: 'indian',
    label: 'Indian',
    query: 'indian',
    tokens: ['indian', 'curry', 'biryani', 'mughlai', 'punjabi'],
    src: 'assets/img/indian.webp',
    thumb: 'assets/img/indian-thumb.webp',
  },
  {
    key: 'italian',
    label: 'Italian',
    query: 'italian',
    tokens: ['italian', 'pasta', 'pizza', 'risotto'],
    src: 'assets/img/italian.webp',
    thumb: 'assets/img/italian-thumb.webp',
  },
  {
    key: 'chinese',
    label: 'Chinese',
    query: 'chinese',
    tokens: ['chinese', 'asian', 'noodle', 'thai', 'dim sum'],
    src: 'assets/img/chinese.webp',
    thumb: 'assets/img/chinese-thumb.webp',
  },
  {
    key: 'cafe',
    label: 'Café',
    query: 'cafe',
    tokens: ['cafe', 'café', 'coffee', 'bakery', 'dessert'],
    src: 'assets/img/cafe.webp',
    thumb: 'assets/img/cafe-thumb.webp',
  },
];

const DEFAULT_MEDIA = {
  src: 'assets/img/dining.webp',
  thumb: 'assets/img/dining-thumb.webp',
};

function mediaFor(restaurant) {
  const cuisine = String(restaurant?.cuisine || '').toLowerCase();

  return (
    CUISINE_MEDIA.find((entry) => entry.tokens.some((token) => cuisine.includes(token))) ||
    DEFAULT_MEDIA
  );
}

function icon(name, className = 'icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = ICONS[name] || '';
  return svg;
}

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);

  if (options.className) {
    node.className = options.className;
  }

  if (options.text !== undefined && options.text !== null) {
    node.textContent = String(options.text);
  }

  if (options.attrs) {
    for (const [name, value] of Object.entries(options.attrs)) {
      if (value === undefined || value === null || value === false) {
        continue;
      }
      node.setAttribute(name, value === true ? '' : String(value));
    }
  }

  if (options.dataset) {
    Object.assign(node.dataset, options.dataset);
  }

  if (options.on) {
    for (const [eventName, handler] of Object.entries(options.on)) {
      node.addEventListener(eventName, handler);
    }
  }

  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  if (children === undefined || children === null) {
    return;
  }

  if (Array.isArray(children)) {
    for (const child of children) {
      appendChildren(node, child);
    }
    return;
  }

  node.append(children instanceof Node ? children : document.createTextNode(String(children)));
}

function spinner() {
  return el('span', { className: 'spinner', attrs: { 'aria-hidden': 'true' } });
}

function loadingRow(label) {
  return el('div', { className: 'loading-row', attrs: { role: 'status' } }, [
    spinner(),
    el('p', { text: label }),
  ]);
}

function metaItem(iconName, text) {
  return el('span', { className: 'meta-item' }, [
    icon(iconName),
    el('span', { text }),
  ]);
}

function photo(src, { width, height, eager = false, className } = {}) {
  return el('img', {
    ...(className ? { className } : {}),
    attrs: {
      src,
      alt: '',
      width,
      height,
      loading: eager ? 'eager' : 'lazy',
      decoding: 'async',
      ...(eager ? { fetchpriority: 'high' } : {}),
    },
  });
}

const STATE_ART = {
  search: `<svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="80" cy="80" r="62" fill="#fff8f2"/>
    <circle cx="70" cy="70" r="30" fill="#fffdfb" stroke="#e2d4c9" stroke-width="2.5"/>
    <circle cx="70" cy="70" r="18" stroke="#e9a13b" stroke-width="3"/>
    <path d="M92 92l16 16" stroke="#b81f2b" stroke-width="7" stroke-linecap="round"/>
    <path d="M63 63c2-4 6-6 10-6" stroke="#e9a13b" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <circle cx="112" cy="48" r="4" fill="#e23744" opacity=".22"/>
    <circle cx="46" cy="116" r="5" fill="#e9a13b" opacity=".3"/>
  </svg>`,
  plate: `<svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="80" cy="82" r="58" fill="#fff8f2"/>
    <circle cx="80" cy="82" r="42" fill="#fffdfb" stroke="#e2d4c9" stroke-width="2.5"/>
    <circle cx="80" cy="82" r="30" stroke="#eadfd7" stroke-width="2" stroke-dasharray="4 6"/>
    <path d="m80 66 4.8 9.7 10.7 1.6-7.7 7.5 1.8 10.6-9.6-5.1-9.6 5.1 1.8-10.6-7.7-7.5 10.7-1.6L80 66Z" fill="#e9a13b"/>
    <path d="M36 52v56" stroke="#dccfc5" stroke-width="3" stroke-linecap="round"/>
    <path d="M124 50v60" stroke="#dccfc5" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  pin: `<svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="80" cy="80" r="60" fill="#fff8f2"/>
    <circle cx="80" cy="80" r="46" stroke="#e2d4c9" stroke-width="2" stroke-dasharray="5 8"/>
    <path d="M80 44c-13 0-23 10-23 23 0 17 23 39 23 39s23-22 23-39c0-13-10-23-23-23Z" fill="#fffdfb" stroke="#b81f2b" stroke-width="3"/>
    <circle cx="80" cy="67" r="8" fill="#e23744"/>
  </svg>`,
  error: `<svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="80" cy="80" r="60" fill="#fff8f2"/>
    <path d="M42 84h76a38 38 0 0 1-76 0Z" fill="#fffdfb" stroke="#e2d4c9" stroke-width="2.5"/>
    <path d="M40 84h80" stroke="#e2d4c9" stroke-width="2.5"/>
    <path d="M64 76c0-4 3-5 3-9M76 76c0-4 3-5 3-9" stroke="#e9a13b" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="112" cy="52" r="16" fill="#e23744"/>
    <path d="M112 45v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M112 59h.01" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
};

function stateArt(kind) {
  const art = el('div', { className: 'state-art', attrs: { 'aria-hidden': 'true' } });
  art.innerHTML = STATE_ART[kind] || STATE_ART.search;
  return art;
}

function ratingLabel(average) {
  if (average === null || average === undefined) {
    return 'No ratings yet';
  }
  if (average >= 4.5) return 'Excellent';
  if (average >= 4.0) return 'Very Good';
  if (average >= 3.0) return 'Good';
  if (average >= 2.0) return 'Average';
  return 'Poor';
}

function computeRating(reviews) {
  if (!reviews.length) {
    return { average: null, count: 0, label: 'No ratings yet' };
  }

  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  const average = Math.round((total / reviews.length) * 10) / 10;

  return { average, count: reviews.length, label: ratingLabel(average) };
}

function formatCount(count) {
  return `${count} ${count === 1 ? 'rating' : 'ratings'}`;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function compareRestaurants(a, b) {
  const aRating = a.rating_count > 0 && a.avg_rating !== null ? a.avg_rating : -1;
  const bRating = b.rating_count > 0 && b.avg_rating !== null ? b.avg_rating : -1;

  if (aRating !== bRating) {
    return bRating - aRating;
  }

  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

function starsDisplay(rating) {
  const wrap = el('span', {
    className: 'stars-display',
    attrs: { role: 'img', 'aria-label': `${rating} out of 5 stars` },
  });

  for (let value = 1; value <= 5; value += 1) {
    wrap.append(
      el('span', {
        className: value <= rating ? 'star-glyph is-on' : 'star-glyph',
        attrs: { 'aria-hidden': 'true' },
        text: '★',
      })
    );
  }

  return wrap;
}

function ratingBadge(average, count) {
  if (average === null || average === undefined || count === 0) {
    return el('span', { className: 'rating-empty', text: 'No ratings yet' });
  }

  return el(
    'span',
    {
      className: 'rating-badge',
      attrs: { 'aria-label': `${average.toFixed(1)} out of 5 from ${formatCount(count)}` },
    },
    [icon('star'), el('span', { text: average.toFixed(1) })]
  );
}

function friendly(error, fallback) {
  if (error instanceof ApiError && error.message) {
    return error.message;
  }
  return fallback;
}

function setSearchError(message) {
  const errorEl = document.getElementById('search-error');
  const input = document.getElementById('search-input');

  if (!errorEl) {
    return;
  }

  errorEl.textContent = message;
  errorEl.hidden = !message;

  if (input) {
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
}

function errorPanel({ title, message, onRetry }) {
  const panel = el('div', {
    className: 'error-panel',
    attrs: { role: 'alert' },
  });

  const body = el('div', { className: 'error-panel__body' });
  body.append(el('h2', { text: title }));
  body.append(el('p', { text: message }));

  if (onRetry) {
    body.append(
      el(
        'button',
        {
          className: 'btn btn-secondary',
          attrs: { type: 'button' },
          on: { click: onRetry },
        },
        [icon('refresh'), el('span', { text: 'Retry' })]
      )
    );
  }

  panel.append(el('div', { className: 'error-panel__icon' }, [icon('alert')]), body);
  return panel;
}

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

function parseRoute() {
  const raw = window.location.hash.replace(/^#/, '');

  if (raw === '' || raw === '/') {
    return { name: 'home' };
  }

  const match = raw.match(/^\/restaurant\/(\d+)(\/review)?\/?$/);

  if (match) {
    return {
      name: match[2] ? 'review' : 'restaurant',
      id: Number(match[1]),
    };
  }

  return { name: 'not-found' };
}

async function handleRoute() {
  const token = ++state.routeToken;
  const route = parseRoute();

  window.scrollTo(0, 0);

  if (route.name === 'home') {
    renderHome();

    if (state.status === 'idle') {
      await ensureRestaurants();
      if (token === state.routeToken && parseRoute().name === 'home') {
        renderHomeDynamic();
      }
    }
    return;
  }

  if (route.name === 'not-found') {
    renderPageNotFound();
    return;
  }

  renderLoadingView();

  const loaded = await ensureRestaurants();

  if (token !== state.routeToken) {
    return;
  }

  if (!loaded) {
    renderLoadError(state.loadError || DEFAULT_LOAD_ERROR);
    return;
  }

  const restaurant = state.restaurants.find((item) => item.id === route.id);

  if (!restaurant) {
    renderRestaurantNotFound();
    return;
  }

  if (route.name === 'review') {
    renderReviewPage(restaurant);
    consumeFlash();
    return;
  }

  await renderRestaurantView(restaurant, token);
}

function ensureRestaurants() {
  if (state.status === 'ready') {
    return Promise.resolve(true);
  }

  if (state.status === 'loading' && state.loadPromise) {
    return state.loadPromise.then(() => state.status === 'ready');
  }

  if (state.status === 'error') {
    return Promise.resolve(false);
  }

  state.status = 'loading';
  state.loadError = null;

  state.loadPromise = getRestaurants()
    .then((restaurants) => {
      state.restaurants = restaurants;
      state.status = 'ready';
      state.loadError = null;
      return true;
    })
    .catch((error) => {
      state.loadError = friendly(error, DEFAULT_LOAD_ERROR);
      state.status = 'error';
      return false;
    });

  return state.loadPromise;
}

function retryLoad() {
  const typed = document.getElementById('search-input');
  if (typed && typed.value) {
    state.lastQuery = typed.value;
  }

  state.status = 'idle';
  state.loadError = null;
  state.loadPromise = null;
  handleRoute();
}

async function refreshRestaurantsSilently() {
  try {
    const restaurants = await getRestaurants();
    state.restaurants = restaurants;
    state.status = 'ready';
    state.loadError = null;

    if (Array.isArray(state.lastResults)) {
      state.lastResults = state.lastResults.map(
        (result) => restaurants.find((item) => item.id === result.id) || result
      );
    }
  } catch {
    // Keep the existing list. The next full load will retry.
  }
}

// ---------------------------------------------------------------------------
// Home: search and results
// ---------------------------------------------------------------------------

function renderHome() {
  document.title = 'Zomato Lite — Find a restaurant. Read the truth.';

  const section = el('section', { className: 'home' });
  section.append(buildHomeHero(), buildCuisineBrowse());
  section.append(
    el('div', { className: 'home-dynamic', attrs: { id: 'home-dynamic' } })
  );

  app.replaceChildren(section);
  renderHomeDynamic();
}

function buildHomeHero() {
  const hero = el('div', { className: 'home-hero' });
  const copy = el('div', { className: 'home-hero__copy' });

  copy.append(
    el('p', { className: 'eyebrow' }, [
      icon('spark'),
      el('span', { text: 'The honest dining guide' }),
    ])
  );
  copy.append(
    el('h1', {}, [
      'Find a restaurant.',
      el('br'),
      el('span', { className: 'accent', text: 'Read the truth.' }),
    ])
  );
  copy.append(
    el('p', {
      className: 'lede',
      text:
        'Search by restaurant, cuisine or location. No account, no ordering — just honest ratings and reviews from real diners.',
    })
  );
  copy.append(createSearchForm());
  copy.append(
    el('ul', { className: 'trust-row' }, [
      trustItem('No account needed'),
      trustItem('Anonymous reviews'),
      trustItem('No ordering'),
    ])
  );

  hero.append(copy, buildHeroMedia());
  return hero;
}

function trustItem(text) {
  return el('li', {}, [icon('check'), el('span', { text })]);
}

function buildHeroMedia() {
  const media = el('div', { className: 'home-hero__media' });

  const figure = el('figure', { className: 'hero-photo' });
  figure.append(
    photo('assets/img/hero-dining.webp', { width: 1200, height: 900, eager: true })
  );
  figure.append(
    el('figcaption', { className: 'hero-photo__caption' }, [
      icon('camera'),
      el('span', { text: 'A table worth talking about' }),
    ])
  );

  const note = el('div', { className: 'hero-note' }, [
    el('span', { className: 'hero-note__icon' }, [icon('star')]),
    el('div', {}, [
      el('p', { className: 'hero-note__title', text: 'Honest ratings, no account' }),
      el('p', {
        className: 'hero-note__text',
        text: 'Real diners. Real opinions. Always anonymous.',
      }),
    ]),
  ]);

  media.append(figure, note);
  return media;
}

function buildCuisineBrowse() {
  const section = el('section', {
    className: 'cuisine-browse',
    attrs: { id: 'cuisine-browse', 'aria-labelledby': 'cuisine-heading' },
  });

  section.append(
    el('div', { className: 'section-head' }, [
      el('div', {}, [
        el('p', { className: 'eyebrow', text: 'Browse by craving' }),
        el('h2', { attrs: { id: 'cuisine-heading' }, text: 'What are you in the mood for?' }),
      ]),
      el('p', { className: 'section-note', text: 'One tap starts a search.' }),
    ])
  );

  const chips = el('div', { className: 'cuisine-chips' });

  for (const cuisine of CUISINE_MEDIA) {
    chips.append(
      el(
        'button',
        {
          className: 'cuisine-chip',
          attrs: {
            type: 'button',
            'aria-label': `Search ${cuisine.label} restaurants`,
          },
          on: {
            click: () => {
              const input = document.getElementById('search-input');
              if (input) {
                input.value = cuisine.query;
              }
              performSearch(cuisine.query);
              requestAnimationFrame(scrollToDynamic);
            },
          },
        },
        [
          photo(cuisine.thumb, { width: 80, height: 80 }),
          el('span', { text: cuisine.label }),
          icon('arrowRight'),
        ]
      )
    );
  }

  section.append(chips);
  return section;
}

function createSearchForm() {
  const form = el('form', {
    className: 'search-form',
    attrs: {
      role: 'search',
      novalidate: '',
      'aria-label': 'Search restaurants',
    },
  });

  const field = el('div', { className: 'search-field' });
  field.append(icon('search'));

  const input = el('input', {
    className: 'search-input',
    attrs: {
      id: 'search-input',
      name: 'term',
      type: 'search',
      placeholder: 'Search by restaurant, cuisine or location',
      autocomplete: 'off',
      'aria-label': 'Search by restaurant, cuisine or location',
      'aria-describedby': 'search-hint search-error',
      value: state.lastQuery,
    },
  });

  field.append(input);

  const submit = el(
    'button',
    {
      className: 'btn btn-primary search-submit',
      attrs: { type: 'submit' },
    },
    [icon('search'), el('span', { text: 'Search' })]
  );

  const error = el('p', {
    className: 'field-error',
    attrs: { id: 'search-error', role: 'alert' },
  });
  error.hidden = true;

  const hint = el('p', {
    className: 'search-hint',
    attrs: { id: 'search-hint' },
    text: 'Try a cuisine, a location or part of a restaurant name.',
  });

  const bar = el('div', { className: 'search-bar' });
  bar.append(field, submit);

  form.append(bar, error, hint);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    performSearch(input.value);
  });

  return form;
}

function renderHomeDynamic() {
  const container = document.getElementById('home-dynamic');

  if (!container) {
    return;
  }

  const browse = document.getElementById('cuisine-browse');
  container.replaceChildren();

  if (state.status === 'loading' || state.status === 'idle') {
    app.setAttribute('aria-busy', 'true');
    if (browse) {
      browse.hidden = false;
    }
    container.append(loadingRow('Loading restaurants…'), skeletonResults());
    return;
  }

  if (state.status === 'error') {
    app.setAttribute('aria-busy', 'false');
    if (browse) {
      browse.hidden = true;
    }
    container.append(
      errorPanel({
        title: 'Restaurants could not be loaded',
        message: state.loadError || DEFAULT_LOAD_ERROR,
        onRetry: retryLoad,
      })
    );
    return;
  }

  app.setAttribute('aria-busy', 'false');

  if (state.lastResults !== null) {
    if (browse) {
      browse.hidden = true;
    }
    container.append(resultsBlock(state.lastResults));
    return;
  }

  if (browse) {
    browse.hidden = false;
  }

  container.append(homePrompt(), buildHowItWorks());
}

function homePrompt() {
  return el('div', { className: 'home-prompt' }, [
    el('div', { className: 'home-prompt__mark' }, [icon('compass')]),
    el('div', {}, [
      el('p', {
        className: 'home-prompt__title',
        text: 'Start with a name, a cuisine or a neighbourhood.',
      }),
      el('p', {
        className: 'home-prompt__text',
        text: 'Search by restaurant, cuisine or location to get started.',
      }),
    ]),
  ]);
}

function buildHowItWorks() {
  const steps = [
    {
      icon: 'search',
      title: 'Search',
      text: 'Find a place by name, cuisine or location.',
    },
    {
      icon: 'star',
      title: 'Read',
      text: 'See the overall rating and every guest review.',
    },
    {
      icon: 'utensils',
      title: 'Share',
      text: 'Leave a rating and help the next diner decide.',
    },
  ];

  return el(
    'div',
    { className: 'how-it-works' },
    steps.map((step) =>
      el('article', { className: 'how-step' }, [
        el('div', { className: 'how-step__top' }, [
          el('span', { className: 'how-step__icon' }, [icon(step.icon)]),
          el('h3', { text: step.title }),
        ]),
        el('p', { text: step.text }),
      ])
    )
  );
}

function skeletonResults() {
  const wrap = el('div', {
    className: 'skeleton-results',
    attrs: { 'aria-hidden': 'true' },
  });

  for (let index = 0; index < 2; index += 1) {
    wrap.append(
      el('div', { className: 'skeleton-card skeleton-card--result' }, [
        el('div', { className: 'skeleton-media' }),
        el('div', { className: 'skeleton-body' }, [
          el('div', { className: 'skeleton-line skeleton-line--lg' }),
          el('div', { className: 'skeleton-line skeleton-line--md' }),
          el('div', { className: 'skeleton-line skeleton-line--sm' }),
        ]),
      ])
    );
  }

  return wrap;
}

function performSearch(rawTerm) {
  const term = rawTerm.trim();
  const input = document.getElementById('search-input');

  if (!term) {
    setSearchError('Please enter a restaurant, cuisine or location.');
    input?.focus();
    return;
  }

  if (state.status === 'loading' || state.status === 'idle') {
    setSearchError('Restaurants are still loading. Please try again in a moment.');
    return;
  }

  if (state.status === 'error') {
    setSearchError('Restaurants could not be loaded. Use Retry below.');
    return;
  }

  setSearchError('');
  state.lastQuery = term;

  if (input) {
    input.value = term;
  }

  const needle = term.toLowerCase();
  const matches = state.restaurants.filter((restaurant) =>
    [restaurant.name, restaurant.cuisine, restaurant.location].some((field) =>
      field.toLowerCase().includes(needle)
    )
  );

  if (matches.length === 1) {
    state.lastResults = null;
    window.location.hash = `#/restaurant/${matches[0].id}`;
    return;
  }

  state.lastResults = matches.slice().sort(compareRestaurants);
  renderHomeDynamic();
  requestAnimationFrame(scrollToDynamic);
}

function scrollToDynamic() {
  const target = document.getElementById('home-dynamic');

  if (!target) {
    return;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

function clearSearch() {
  state.lastQuery = '';
  state.lastResults = null;

  const input = document.getElementById('search-input');
  if (input) {
    input.value = '';
  }

  setSearchError('');
  renderHomeDynamic();
  document.getElementById('search-input')?.focus();
}

function resultsBlock(results) {
  const section = el('section', {
    className: 'results',
    attrs: { 'aria-label': 'Search results' },
  });

  if (!results.length) {
    const empty = el('div', { className: 'empty-state' }, [
      stateArt('search'),
      el('h2', { text: 'No restaurants found' }),
      el('p', { text: 'Try a different restaurant name, cuisine or location.' }),
      el('button', {
        className: 'btn btn-secondary',
        attrs: { type: 'button' },
        text: 'Clear search',
        on: { click: clearSearch },
      }),
    ]);
    section.append(empty);
    return section;
  }

  const head = el('div', { className: 'results-head' }, [
    el('div', {}, [
      el('h2', {
        text: `${results.length} ${results.length === 1 ? 'restaurant' : 'restaurants'} found`,
      }),
      el('p', { className: 'results-query', text: `for “${state.lastQuery}”` }),
    ]),
    el('button', {
      className: 'link-button',
      attrs: { type: 'button' },
      text: 'Clear search',
      on: { click: clearSearch },
    }),
  ]);

  const list = el('ul', { className: 'results-list' });

  for (const restaurant of results) {
    const item = el('li');
    const media = mediaFor(restaurant);
    const card = el('a', {
      className: 'result-card',
      attrs: { href: `#/restaurant/${restaurant.id}` },
    });

    card.append(
      el('div', { className: 'result-card__media' }, [
        photo(media.src, { width: 900, height: 576 }),
        el('div', { className: 'result-card__media-top' }, [
          ratingBadge(restaurant.avg_rating, restaurant.rating_count),
          el('span', { className: 'result-card__type', text: restaurant.type }),
        ]),
      ])
    );

    const body = el('div', { className: 'result-card__body' });
    body.append(el('h3', { text: restaurant.name }));
    body.append(
      el('p', { className: 'card-meta' }, [
        metaItem('pin', restaurant.location),
        metaItem('bowl', restaurant.cuisine),
      ])
    );

    const cardLabel =
      restaurant.rating_count > 0 && restaurant.avg_rating !== null
        ? `${ratingLabel(restaurant.avg_rating)} · ${formatCount(restaurant.rating_count)}`
        : 'No ratings yet';

    body.append(
      el('div', { className: 'result-card__foot' }, [
        el('span', { className: 'result-card__label', text: cardLabel }),
        el('span', { className: 'card-cta' }, [
          el('span', { text: 'View reviews' }),
          icon('arrowRight'),
        ]),
      ])
    );

    card.append(body);
    item.append(card);
    list.append(item);
  }

  section.append(head, list);
  return section;
}

// ---------------------------------------------------------------------------
// Restaurant view
// ---------------------------------------------------------------------------

function renderLoadingView() {
  document.title = 'Loading… — Zomato Lite';
  app.setAttribute('aria-busy', 'true');

  const view = el('section', { className: 'restaurant-view' });

  view.append(loadingRow('Loading restaurant…'));

  view.append(
    el('div', { className: 'skeleton-card skeleton-hero', attrs: { 'aria-hidden': 'true' } }, [
      el('div', { className: 'skeleton-media skeleton-media--hero' }),
      el('div', { className: 'skeleton-body' }, [
        el('div', { className: 'skeleton-line skeleton-line--sm' }),
        el('div', { className: 'skeleton-line skeleton-line--lg' }),
        el('div', { className: 'skeleton-line skeleton-line--md' }),
      ]),
    ])
  );

  view.append(
    el('div', { className: 'skeleton-card', attrs: { 'aria-hidden': 'true' } }, [
      el('div', { className: 'skeleton-body' }, [
        el('div', { className: 'skeleton-line skeleton-line--sm' }),
        el('div', { className: 'skeleton-line skeleton-line--lg' }),
        el('div', { className: 'skeleton-line skeleton-line--md' }),
      ]),
    ])
  );

  app.replaceChildren(view);
}

async function renderRestaurantView(restaurant, token) {
  document.title = `${restaurant.name} — Zomato Lite`;

  let reviews = null;
  let reviewError = null;

  try {
    reviews = await getReviews(restaurant.id);
  } catch (error) {
    reviewError = friendly(error, DEFAULT_REVIEW_ERROR);
  }

  if (token !== state.routeToken) {
    return;
  }

  app.setAttribute('aria-busy', 'false');

  const view = el('section', { className: 'restaurant-view' });
  view.append(backToSearchLink());

  const ratingInfo = reviews
    ? computeRating(reviews)
    : {
        average: restaurant.avg_rating,
        count: restaurant.rating_count,
        label: ratingLabel(restaurant.avg_rating),
      };

  view.append(buildRestaurantSummary(restaurant, ratingInfo));

  if (reviewError) {
    view.append(
      errorPanel({
        title: 'Reviews could not be loaded',
        message: reviewError,
        onRetry: () => handleRoute(),
      })
    );
  } else {
    view.append(reviewsBlock(reviews, restaurant));
  }

  view.append(
    el('div', { className: 'sticky-cta' }, [
      el('a', {
        className: 'btn btn-primary btn-block',
        attrs: { href: `#/restaurant/${restaurant.id}/review` },
        text: 'Write a review',
      }),
    ])
  );

  app.replaceChildren(view);
  consumeFlash();
}

function backToSearchLink() {
  const fromResults = Array.isArray(state.lastResults) && state.lastResults.length > 0;

  return el(
    'a',
    {
      className: 'back-link',
      attrs: { href: '#/' },
    },
    [icon('arrowLeft'), el('span', { text: fromResults ? 'Back to results' : 'Back to search' })]
  );
}

function buildRestaurantSummary(restaurant, ratingInfo) {
  const header = el('header', { className: 'restaurant-hero' });
  const media = mediaFor(restaurant);

  const mediaWrap = el('div', { className: 'restaurant-hero__media' });
  mediaWrap.append(photo(media.src, { width: 900, height: 576, eager: true }));
  mediaWrap.append(
    el('div', { className: 'restaurant-hero__overlay' }, [
      el('p', { className: 'eyebrow eyebrow--light', text: 'Restaurant' }),
      el('h1', { className: 'restaurant-title', text: restaurant.name }),
      el('div', { className: 'meta-row meta-row--light' }, [
        metaItem('pin', restaurant.location),
        metaItem('bowl', restaurant.cuisine),
        metaItem('store', restaurant.type),
      ]),
    ])
  );

  const body = el('div', { className: 'restaurant-hero__body' }, [
    ratingPanel(ratingInfo),
    el('div', { className: 'restaurant-hero__side' }, [
      el('a', {
        className: 'btn btn-primary',
        attrs: { href: `#/restaurant/${restaurant.id}/review` },
        text: 'Write a review',
      }),
    ]),
  ]);

  header.append(mediaWrap, body);
  return header;
}

function ratingPanel(ratingInfo) {
  const panel = el('div', { className: 'rating-panel' });

  if (!ratingInfo || ratingInfo.count === 0 || ratingInfo.average === null) {
    panel.classList.add('rating-panel--empty');
    panel.append(el('span', { className: 'rating-empty-badge', text: 'No ratings yet' }));
    panel.append(el('p', { className: 'rating-count', text: 'Be the first to review' }));
    return panel;
  }

  panel.append(
    el('div', { className: 'rating-panel__row' }, [
      el(
        'span',
        {
          className: 'rating-badge rating-badge--lg',
          attrs: {
            'aria-label': `Rated ${ratingInfo.average.toFixed(1)} out of 5 from ${formatCount(
              ratingInfo.count
            )}`,
          },
        },
        [icon('star'), el('span', { text: ratingInfo.average.toFixed(1) })]
      ),
      el('div', { className: 'rating-panel__meta' }, [
        el('p', { className: 'rating-label', text: ratingInfo.label }),
        el('p', { className: 'rating-count', text: formatCount(ratingInfo.count) }),
      ]),
    ])
  );

  panel.append(fractionalStars(ratingInfo.average));
  return panel;
}

function fractionalStars(average) {
  const wrap = el('span', {
    className: 'stars-fraction',
    attrs: { role: 'img', 'aria-label': `${average.toFixed(1)} out of 5 stars` },
  });

  wrap.append(
    el('span', {
      className: 'stars-fraction__base',
      attrs: { 'aria-hidden': 'true' },
      text: '★★★★★',
    })
  );

  const fill = el('span', {
    className: 'stars-fraction__fill',
    attrs: { 'aria-hidden': 'true' },
    text: '★★★★★',
  });
  fill.style.width = `${Math.max(0, Math.min(100, (average / 5) * 100))}%`;
  wrap.append(fill);

  return wrap;
}

function reviewsBlock(reviews, restaurant) {
  const section = el('section', {
    className: 'reviews-section',
    attrs: { 'aria-label': 'Reviews' },
  });

  if (!reviews.length) {
    section.append(
      el('div', { className: 'empty-state' }, [
        stateArt('plate'),
        el('h2', { text: 'No reviews yet. Be the first to review' }),
        el('p', { text: 'Share a rating to help the next diner decide.' }),
        el('a', {
          className: 'btn btn-primary',
          attrs: { href: `#/restaurant/${restaurant.id}/review` },
          text: 'Write a review',
        }),
      ])
    );
    return section;
  }

  section.append(latestReviewCard(reviews[0]));

  const olderReviews = reviews.slice(1);

  section.append(
    el('div', { className: 'reviews-head' }, [
      el('h2', { text: 'All reviews' }),
      el('span', {
        className: 'count-pill',
        attrs: { 'aria-label': `${reviews.length} reviews` },
        text: String(reviews.length),
      }),
    ])
  );

  if (!olderReviews.length) {
    section.append(
      el('p', { className: 'muted-note', text: 'The highlighted review is the only one so far.' })
    );
    return section;
  }

  const list = el('div', { className: 'review-list' });

  for (const review of olderReviews) {
    list.append(reviewItem(review));
  }

  section.append(list);
  return section;
}

function reviewAuthor(review) {
  const row = el('div', { className: 'review-author' });
  row.append(el('span', { className: 'avatar', attrs: { 'aria-hidden': 'true' }, text: 'G' }));

  const details = el('div', { className: 'review-author__details' });
  details.append(el('p', { className: 'review-author__name', text: review.reviewer }));
  details.append(
    el('time', {
      className: 'review-date',
      attrs: { datetime: review.created_at },
      text: formatDate(review.created_at),
    })
  );

  row.append(details);
  return row;
}

function latestReviewCard(review) {
  const card = el('article', { className: 'latest-review' });

  card.append(
    el('div', { className: 'latest-review__top' }, [
      el('span', { className: 'latest-badge' }, [
        icon('spark'),
        el('span', { text: 'Latest review' }),
      ]),
      starsDisplay(review.rating),
    ])
  );

  card.append(reviewAuthor(review));

  if (review.review) {
    card.append(el('p', { className: 'review-text', text: review.review }));
  }

  return card;
}

function reviewItem(review) {
  const item = el('article', { className: 'review-item' });

  item.append(
    el('div', { className: 'review-item__head' }, [reviewAuthor(review), starsDisplay(review.rating)])
  );

  if (review.review) {
    item.append(el('p', { className: 'review-text review-text--sm', text: review.review }));
  }

  return item;
}

// ---------------------------------------------------------------------------
// Write a review
// ---------------------------------------------------------------------------

function renderReviewPage(restaurant) {
  document.title = `Write a review for ${restaurant.name} — Zomato Lite`;
  app.setAttribute('aria-busy', 'false');

  const view = el('section', { className: 'review-view' });

  view.append(
    el(
      'a',
      {
        className: 'back-link',
        attrs: { href: `#/restaurant/${restaurant.id}` },
      },
      [icon('arrowLeft'), el('span', { text: 'Back to restaurant' })]
    )
  );

  const card = el('div', { className: 'card review-card' });
  card.append(el('p', { className: 'eyebrow', text: 'Your review' }));
  card.append(el('h1', { text: 'Write a review' }));

  const context = el('div', { className: 'restaurant-context' });
  const contextMedia = mediaFor(restaurant);
  const contextMark = el('div', {
    className: 'restaurant-context__mark',
    attrs: { 'aria-hidden': 'true' },
  });
  contextMark.append(
    photo(contextMedia.src, { width: 900, height: 576 })
  );
  context.append(contextMark);

  const contextText = el('div');
  contextText.append(el('p', { className: 'restaurant-context__name', text: restaurant.name }));
  contextText.append(
    el('p', {
      className: 'restaurant-context__meta',
      text: `${restaurant.location} · ${restaurant.cuisine} · ${restaurant.type}`,
    })
  );
  context.append(contextText);
  card.append(context);

  const form = el('form', {
    attrs: { novalidate: '', 'aria-label': `Write a review for ${restaurant.name}` },
  });

  // Star selector ----------------------------------------------------------
  const starField = el('fieldset', {
    className: 'star-field',
    attrs: { 'aria-describedby': 'rating-error' },
  });
  starField.append(
    el('legend', {}, ['Your rating ', el('span', { className: 'required', text: '*' })])
  );

  const starsWrap = el('div', { className: 'stars-input' });

  for (let value = 1; value <= 5; value += 1) {
    const label = el('label', { className: 'star', dataset: { value: String(value) } });
    const input = el('input', {
      attrs: {
        type: 'radio',
        name: 'rating',
        value: String(value),
        'aria-label': `${value} ${value === 1 ? 'star' : 'stars'}`,
      },
    });

    label.append(input);
    label.append(
      el('span', {
        className: 'star-glyph',
        attrs: { 'aria-hidden': 'true' },
        text: '★',
      })
    );
    starsWrap.append(label);
  }

  const starCaption = el('p', {
    className: 'star-caption',
    attrs: { 'aria-live': 'polite' },
    text: 'Tap a star to rate',
  });

  starField.append(starsWrap, starCaption);

  const ratingError = el('p', {
    className: 'field-error',
    attrs: { id: 'rating-error', role: 'alert' },
  });
  ratingError.hidden = true;

  form.append(starField, ratingError);

  // Review text ------------------------------------------------------------
  const textField = el('div', { className: 'field' });
  textField.append(
    el('label', { className: 'field-label', attrs: { for: 'review-text' } }, [
      'Your review ',
      el('span', { className: 'optional', text: '(optional)' }),
    ])
  );

  const textarea = el('textarea', {
    className: 'review-textarea',
    attrs: {
      id: 'review-text',
      name: 'review',
      rows: '5',
      maxlength: String(MAX_REVIEW_LENGTH),
      placeholder: 'What did you eat? How were the service and the vibe?',
      'aria-describedby': 'char-counter text-error',
    },
  });

  const counterRow = el('div', { className: 'counter-row' });
  const counter = el('span', {
    className: 'char-counter',
    attrs: { id: 'char-counter', 'aria-live': 'polite' },
    text: `${MAX_REVIEW_LENGTH} characters left`,
  });
  counterRow.append(counter);

  const textError = el('p', {
    className: 'field-error',
    attrs: { id: 'text-error', role: 'alert' },
  });
  textError.hidden = true;

  textField.append(textarea, counterRow, textError);
  form.append(textField);

  const saveErrorSlot = el('div', { className: 'save-error-slot' });

  const actions = el('div', { className: 'form-actions' });
  const submitButton = el('button', {
    className: 'btn btn-primary',
    attrs: { type: 'submit' },
    text: 'Post review',
  });
  const cancelLink = el('a', {
    className: 'btn btn-secondary',
    attrs: { href: `#/restaurant/${restaurant.id}` },
    text: 'Cancel',
  });
  actions.append(submitButton, cancelLink);

  form.append(saveErrorSlot, actions);

  // Behaviour --------------------------------------------------------------
  const starLabels = [...starsWrap.querySelectorAll('.star')];
  let selectedRating = 0;
  let submitting = false;

  function paintStars(value) {
    for (const label of starLabels) {
      label.classList.toggle('is-filled', Number(label.dataset.value) <= value);
    }

    starCaption.textContent = value
      ? `${value} ${value === 1 ? 'star' : 'stars'} · ${ratingLabel(value)}`
      : 'Tap a star to rate';
  }

  function hideError(node) {
    node.textContent = '';
    node.hidden = true;
  }

  function showError(node, message) {
    node.textContent = message;
    node.hidden = false;
  }

  function updateCounter() {
    const remaining = MAX_REVIEW_LENGTH - textarea.value.length;
    counter.textContent = `${remaining} ${remaining === 1 ? 'character' : 'characters'} left`;
    counter.classList.toggle('is-near', remaining <= 50 && remaining > 0);
    counter.classList.toggle('is-over', remaining < 0);

    if (remaining >= 0) {
      hideError(textError);
    } else {
      showError(textError, `Review must be ${MAX_REVIEW_LENGTH} characters or fewer.`);
    }
  }

  function clearSaveError() {
    saveErrorSlot.replaceChildren();
  }

  function showSaveError(error) {
    clearSaveError();

    const message = error instanceof ApiError && error.status >= 400 && error.status < 500
      ? error.message
      : SAVE_ERROR;

    const alert = el('div', {
      className: 'alert alert-error',
      attrs: { role: 'alert' },
    });
    alert.append(icon('alert'));
    alert.append(el('p', { text: message }));
    alert.append(
      el('button', {
        className: 'btn btn-secondary',
        attrs: { type: 'button' },
        text: 'Retry',
        on: { click: () => submitReview() },
      })
    );

    saveErrorSlot.append(alert);
  }

  async function submitReview() {
    if (submitting) {
      return;
    }

    const checked = starsWrap.querySelector('input[name="rating"]:checked');
    const rating = checked ? Number(checked.value) : 0;
    const reviewText = textarea.value;
    let invalid = false;

    hideError(ratingError);
    hideError(textError);
    clearSaveError();

    if (!rating) {
      showError(ratingError, 'Please select a rating');
      starsWrap.querySelector('input')?.focus();
      invalid = true;
    }

    if (reviewText.length > MAX_REVIEW_LENGTH) {
      showError(textError, `Review must be ${MAX_REVIEW_LENGTH} characters or fewer.`);
      invalid = true;
    }

    if (invalid) {
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Posting…';
    form.setAttribute('aria-busy', 'true');

    try {
      await postReview({
        restaurantId: restaurant.id,
        rating,
        review: reviewText.trim() ? reviewText : undefined,
      });

      state.flash = 'Your review has been posted.';
      void refreshRestaurantsSilently();
      window.location.hash = `#/restaurant/${restaurant.id}`;
    } catch (error) {
      showSaveError(error);
      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = 'Post review';
      form.setAttribute('aria-busy', 'false');
    }
  }

  starsWrap.addEventListener('change', (event) => {
    if (event.target.name !== 'rating') {
      return;
    }
    selectedRating = Number(event.target.value);
    paintStars(selectedRating);
    hideError(ratingError);
  });

  starsWrap.addEventListener('mouseover', (event) => {
    const label = event.target.closest('.star');
    if (label) {
      paintStars(Number(label.dataset.value));
    }
  });

  starsWrap.addEventListener('mouseleave', () => paintStars(selectedRating));

  starsWrap.addEventListener('focusin', (event) => {
    const label = event.target.closest('.star');
    if (label) {
      paintStars(Number(label.dataset.value));
    }
  });

  starsWrap.addEventListener('focusout', () => paintStars(selectedRating));

  starsWrap.addEventListener('keydown', (event) => {
    const input = event.target.closest('input[name="rating"]');
    if (!input) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input.checked = true;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  textarea.addEventListener('input', updateCounter);
  updateCounter();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitReview();
  });

  card.append(form);

  const layout = el('div', { className: 'review-layout' });
  layout.append(card, reviewAside(restaurant));

  view.append(layout);
  app.replaceChildren(view);
  consumeFlash();
}

function reviewAside(restaurant) {
  const media = mediaFor(restaurant);
  const aside = el('aside', {
    className: 'review-aside',
    attrs: { 'aria-label': 'Review tips' },
  });

  const info = el('div', { className: 'aside-card aside-card--info' });
  const cover = el('div', { className: 'aside-cover' });
  cover.append(photo(media.src, { width: 900, height: 576 }));

  const body = el('div', { className: 'aside-body' });
  body.append(el('p', { className: 'aside-kicker', text: 'You are reviewing' }));
  body.append(el('p', { className: 'aside-name', text: restaurant.name }));
  body.append(
    el('p', {
      className: 'aside-meta',
      text: `${restaurant.location} · ${restaurant.cuisine} · ${restaurant.type}`,
    })
  );

  const ratingRow = el('div', { className: 'aside-rating' });
  if (restaurant.rating_count > 0 && restaurant.avg_rating !== null) {
    ratingRow.append(ratingBadge(restaurant.avg_rating, restaurant.rating_count));
    ratingRow.append(
      el('span', {
        className: 'aside-rating__label',
        text: `${ratingLabel(restaurant.avg_rating)} · ${formatCount(restaurant.rating_count)}`,
      })
    );
  } else {
    ratingRow.append(el('span', { className: 'rating-empty', text: 'No ratings yet' }));
  }
  body.append(ratingRow);

  info.append(cover, body);

  const tips = el('div', { className: 'aside-card tips-card' }, [
    el('h2', { text: 'Make it useful' }),
    el('ul', {}, [
      tipRow('utensils', 'Say what you ate — the dish makes a review memorable.'),
      tipRow('star', 'Rate the whole visit: food, service and vibe.'),
      tipRow('check', 'Keep it honest and kind. It is anonymous either way.'),
    ]),
  ]);

  aside.append(info, tips);
  return aside;
}

function tipRow(iconName, text) {
  return el('li', {}, [icon(iconName), el('span', { text })]);
}

// ---------------------------------------------------------------------------
// Empty, error and not-found views
// ---------------------------------------------------------------------------

function renderLoadError(message) {
  document.title = 'Something went wrong — Zomato Lite';
  app.setAttribute('aria-busy', 'false');

  const view = el('section', { className: 'state-view' });
  view.append(stateArt('error'));
  view.append(el('p', { className: 'eyebrow', text: 'Connection problem' }));
  view.append(el('h1', { text: 'We could not load the app' }));
  view.append(el('p', { text: message }));
  view.append(
    el(
      'button',
      {
        className: 'btn btn-primary',
        attrs: { type: 'button' },
        on: { click: retryLoad },
      },
      [icon('refresh'), el('span', { text: 'Try again' })]
    )
  );

  app.replaceChildren(view);
}

function renderRestaurantNotFound() {
  document.title = 'Restaurant not found — Zomato Lite';
  app.setAttribute('aria-busy', 'false');

  const view = el('section', { className: 'state-view' });
  view.append(stateArt('pin'));
  view.append(el('p', { className: 'eyebrow', text: 'Not found' }));
  view.append(el('h1', { text: 'Restaurant not found' }));
  view.append(
    el('p', {
      text: 'The restaurant you are looking for does not exist or may have been removed.',
    })
  );
  view.append(
    el('a', {
      className: 'btn btn-primary',
      attrs: { href: '#/' },
      text: 'Back to search',
    })
  );

  app.replaceChildren(view);
}

function renderPageNotFound() {
  document.title = 'Page not found — Zomato Lite';
  app.setAttribute('aria-busy', 'false');

  const view = el('section', { className: 'state-view' });
  view.append(stateArt('search'));
  view.append(el('p', { className: 'eyebrow', text: '404' }));
  view.append(el('h1', { text: 'Page not found' }));
  view.append(el('p', { text: 'The page you are looking for does not exist.' }));
  view.append(
    el('a', {
      className: 'btn btn-primary',
      attrs: { href: '#/' },
      text: 'Back to search',
    })
  );

  app.replaceChildren(view);
}

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------

function consumeFlash() {
  if (!state.flash) {
    return;
  }

  const message = state.flash;
  state.flash = null;
  showToast(message);
}

function showToast(message) {
  const toast = el('div', { className: 'toast' }, [
    icon('check'),
    el('span', { text: message }),
  ]);

  toastRegion.append(toast);

  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 250);
  }, 4000);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

if (!window.location.hash) {
  history.replaceState(null, '', '#/');
}

window.addEventListener('hashchange', handleRoute);
handleRoute();
