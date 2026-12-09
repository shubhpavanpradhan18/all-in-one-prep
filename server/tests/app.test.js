// App-level behaviour that needs no database: settings checks, security
// headers, JSON errors and the browser-origin allowlist.

process.env.JWT_SECRET = 'test-secret-not-for-production';
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { checkEnv, allowedOrigins } = require('../config/env');

test('settings: production needs a long secret and the site address', () => {
  const prod = checkEnv({ NODE_ENV: 'production', MONGO_URI: 'mongodb://x', JWT_SECRET: 'short' });
  assert.ok(prod.problems.some((p) => /JWT_SECRET/.test(p)));
  assert.ok(prod.problems.some((p) => /CLIENT_ORIGIN/.test(p)));
  const ok = checkEnv({ NODE_ENV: 'production', MONGO_URI: 'mongodb://x', JWT_SECRET: 'x'.repeat(40), CLIENT_ORIGIN: 'https://a.vercel.app', LLM_BASE_URL: 'u', LLM_API_KEY: 'k', LLM_MODEL: 'm', JUDGE0_URL: 'j' });
  assert.deepEqual(ok, { problems: [], warnings: [] });
  assert.equal(checkEnv({ MONGO_URI: 'm', JWT_SECRET: 's' }).warnings.length, 2); // AI and code runner off
  assert.deepEqual(allowedOrigins({ CLIENT_ORIGIN: 'https://a.vercel.app/, https://b.com' }), ['https://a.vercel.app', 'https://b.com']);
});

test('app: security headers, JSON 404s and readable errors', async () => {
  const app = require('../app');
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers['x-content-type-options'], 'nosniff');
  assert.ok(health.headers['content-security-policy']);
  const missing = await request(app).get('/api/no-such-route');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.message, 'Not found.');
  const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
  assert.equal(bad.status, 400);
  assert.match(bad.body.message, /could not be read/);
  const noToken = await request(app).get('/api/placement/overview');
  assert.equal(noToken.status, 401);
});

test('app: only the listed front end can call the API from a browser', async () => {
  const p = require.resolve('../app');
  delete require.cache[p];
  process.env.CLIENT_ORIGIN = 'https://prep.vercel.app';
  try {
    const app = require('../app');
    const ok = await request(app).get('/api/health').set('Origin', 'https://prep.vercel.app');
    assert.equal(ok.headers['access-control-allow-origin'], 'https://prep.vercel.app');
    const other = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    assert.equal(other.headers['access-control-allow-origin'], undefined);
  } finally { delete process.env.CLIENT_ORIGIN; delete require.cache[p]; }
});
