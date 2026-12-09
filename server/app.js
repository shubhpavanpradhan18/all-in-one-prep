const express = require('express');
const cors = require('cors');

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

app.use(cors());
// Photos arrive as data URLs, so this one route accepts a larger body.
app.use('/api/auth/me/photo', express.json({ limit: '450kb' }));
app.use(express.json());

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

module.exports = app;
