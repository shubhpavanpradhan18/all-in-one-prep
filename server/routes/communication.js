const express = require('express');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');
const c = require('../controllers/communicationController');

const router = express.Router();
router.use(requireAuth);

// Every submission or GD turn is an AI call. 60 an hour covers several
// discussions plus JAM and email practice.
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: (req) => req.user.id,
  message: { message: "You've practised a lot in the last hour. Take a short break and come back." },
});

router.get('/options', c.options);
router.get('/task', c.task);
router.post('/jam', aiLimiter, c.submitJam);
router.post('/email', aiLimiter, c.submitEmail);
router.post('/gd', aiLimiter, c.startGd);
router.post('/gd/:id/say', aiLimiter, c.sayGd);
router.post('/gd/:id/finish', aiLimiter, c.finishGd);
router.get('/:id', c.getPractice);

module.exports = router;
