const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { allowedOrigins } = require('./config/env');

const authRoutes = require('./routes/auth');
const questionRoutes = require('./routes/questions');
const resourceRoutes = require('./routes/resources');
const attemptRoutes = require('./routes/attempts');
const resumeRoutes = require('./routes/resume');
const prepRoutes = require('./routes/prep');
const patternRoutes = require('./routes/patterns');

// Just the Express app, no DB connection or app.listen here — that split
// is what lets the smoke test require this file, attach it to an in-memory
// Mongo instance it controls, and call endpoints directly without needing
// a real server process or a real Atlas connection string.
const app = express();

const PROD = process.env.NODE_ENV === 'production';

// Render (and most hosts) sit behind one proxy; this makes req.ip the real
// visitor, which the login rate limit relies on.
app.set('trust proxy', 1);
// The API lives on a different site from the front end (Render vs Vercel), and
// every route needs a login token, so cross-origin reads are allowed.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());

// Only the site's own front end may call the API from a browser.
const origins = allowedOrigins();
app.use(cors(origins.length ? {
  origin: (origin, cb) => cb(null, !origin || origins.includes(origin.replace(/\/$/, ''))),
} : {}));

// In production, 500 responses keep their friendly message but drop the
// internal error text, which is logged instead.
app.use((req, res, next) => {
  if (!PROD) return next();
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 500 && body && typeof body === 'object' && 'error' in body) {
      const { error, ...rest } = body;
      console.error(`${req.method} ${req.originalUrl}:`, error);
      return json(rest);
    }
    return json(body);
  };
  next();
});
// Photos arrive as data URLs, so this one route accepts a larger body.
app.use('/api/auth/me/photo', express.json({ limit: '450kb' }));
app.use(express.json());
// Express 5 leaves req.body undefined when a request has no JSON body.
// Handlers read fields from it, so give them an empty object instead.
app.use((req, res, next) => { if (req.body === undefined) req.body = {}; next(); });

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/attempts', attemptRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/prep', prepRoutes);
app.use('/api/patterns', patternRoutes);
app.use('/api/mock', require('./routes/mock'));
app.use('/api/interviews', require('./routes/interviews'));
app.use('/api/design', require('./routes/design'));
app.use('/api/placement', require('./routes/placement'));
app.use('/api/communication', require('./routes/communication'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/users/:id/photo', require('./middleware/auth'), require('./controllers/userController').getPhoto);
app.use('/api/notices', require('./middleware/auth'), require('./controllers/placementController').notices);

// Unknown API routes get a JSON 404 rather than an HTML page.
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));

// Bad JSON, oversized bodies and anything unexpected end up here.
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request could not be read. Refresh and try again.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That upload is too large.' });
  console.error(err);
  res.status(err.status || 500).json({ message: 'Something went wrong. Please try again.' });
});

module.exports = app;
