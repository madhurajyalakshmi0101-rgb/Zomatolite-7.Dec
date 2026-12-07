/**
 * Local development server.
 *
 * Vercel handles routing in production. This tiny server lets us run the same
 * API handlers and static files locally on Windows, where `vercel dev` may be
 * blocked by symlink permissions. It is not deployed as a function.
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import restaurantsHandler from '../api/restaurants/index.js';
import reviewsHandler from '../api/reviews/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function enhanceResponse(res) {
  res.status = (statusCode) => {
    res.statusCode = statusCode;
    return res;
  };

  res.json = (payload) => {
    if (!res.hasHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(payload));
    return res;
  };
}

async function readBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return undefined;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return undefined;
  }

  const raw = Buffer.concat(chunks).toString('utf8');

  if ((req.headers['content-type'] || '').includes('application/json')) {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }

  return raw;
}

async function serveStatic(req, res, url) {
  let pathname;

  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.statusCode = 400;
    res.end('Bad request');
    return;
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }

  const filePath = path.resolve(root, `.${pathname}`);

  if (!filePath.startsWith(root + path.sep)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  try {
    const info = await stat(filePath);

    if (!info.isFile()) {
      throw new Error('Not a file');
    }

    const content = await readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();

    res.statusCode = 200;
    res.setHeader('Content-Type', MIME_TYPES[extension] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  enhanceResponse(res);

  const isApi =
    url.pathname === '/api/restaurants' ||
    url.pathname === '/api/restaurants/' ||
    url.pathname === '/api/reviews' ||
    url.pathname === '/api/reviews/';

  if (!isApi) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, HEAD');
      res.end('Method not allowed');
      return;
    }

    await serveStatic(req, res, url);
    return;
  }

  req.query = Object.fromEntries(url.searchParams);

  try {
    req.body = await readBody(req);
  } catch {
    res.statusCode = 400;
    res.json({ error: 'Please check your review and try again.' });
    return;
  }

  try {
    if (url.pathname.startsWith('/api/restaurants')) {
      await restaurantsHandler(req, res);
    } else {
      await reviewsHandler(req, res);
    }
  } catch (error) {
    console.error('Unhandled local API error:', error);
    if (!res.writableEnded) {
      res.statusCode = 500;
      res.json({ error: 'Something went wrong. Please try again.' });
    }
  }
});

server.listen(port, host, () => {
  console.log(`Zomato Lite dev server: http://${host}:${port}`);
});
