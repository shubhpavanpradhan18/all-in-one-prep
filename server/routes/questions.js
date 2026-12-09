const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const requireAuth = require('../middleware/auth');
// Roles are read from the database on each request, so a promotion works
// at once and a removed admin loses access at once (not when the token expires).
const requireRole = require('../middleware/requireCurrentRole');
const {
  listQuestions,
  listTopics,
  submitQuestion,
  listPending,
  listPendingTemplates,
  reviewQuestion,
  reviewTemplate,
} = require('../controllers/questionController');
const { runCode, submitCode, listLanguages } = require('../controllers/codeController');

// Every run or submit uses the code runner, which may be a paid or shared
// service, so cap it per student. 30 per 10 minutes is plenty for real
// practice (a fresh attempt at a problem is usually a few runs and a submit).
const codeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user.id,
  message: { message: "You've run code a lot in the last few minutes. Wait a little, then try again." },
});

// All question routes require login: even browsing the bank needs an account.
router.use(requireAuth);

router.get('/', listQuestions);                                     // any logged-in user
router.get('/topics', listTopics);                                   // any logged-in user
router.get('/languages', listLanguages);                             // any logged-in user
router.post('/:id/run', codeLimiter, runCode);                       // any logged-in user
router.post('/:id/submit', codeLimiter, submitCode);                 // any logged-in user
router.post('/', requireRole('contributor', 'admin'), submitQuestion);
router.get('/pending', requireRole('admin'), listPending);
router.get('/pending-templates', requireRole('admin'), listPendingTemplates);
router.patch('/templates/:templateId/review', requireRole('admin'), reviewTemplate);
router.patch('/:id/review', requireRole('admin'), reviewQuestion);

module.exports = router;
