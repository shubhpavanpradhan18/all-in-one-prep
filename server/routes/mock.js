const express = require('express');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');
const c = require('../controllers/mockController');

const router = express.Router();
router.use(requireAuth);

// Coding submissions in a mock use the code runner; allow a little more
// than practice since a test has several problems.
const mockCodeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  keyGenerator: (req) => req.user.id,
  message: { message: "You've submitted code a lot in the last few minutes. Wait a little, then try again." },
});

router.get('/tests', c.listTests);
router.post('/tests/:slug/start', c.startTest);
router.get('/attempts', c.listAttempts);
router.get('/attempts/:id', c.getAttempt);
router.put('/attempts/:id/answers', c.saveAnswer);
router.post('/attempts/:id/code', mockCodeLimiter, c.submitMockCode);
router.post('/attempts/:id/next', c.nextSection);
router.post('/attempts/:id/end', c.endAttempt);
router.get('/attempts/:id/report', c.getReport);

module.exports = router;
