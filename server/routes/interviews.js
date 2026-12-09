const express = require('express');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');
const c = require('../controllers/interviewController');

const router = express.Router();
router.use(requireAuth);

// Every answer is an AI call. 60 an hour covers several full interviews.
const answerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: (req) => req.user.id,
  message: { message: "You've sent a lot of answers in the last hour. Take a short break and come back." },
});

router.get('/options', c.getOptions);
router.post('/', c.startInterview);
router.get('/:id', c.getInterview);
router.post('/:id/answer', answerLimiter, c.answer);
router.post('/:id/finish', answerLimiter, c.finish);

module.exports = router;
