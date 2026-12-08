const express = require('express');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');
const { prepChat } = require('../controllers/prepController');

const router = express.Router();

// Every Prep message is an AI call, so cap it per student. 40 an hour is
// plenty for real study use and stops one account from running up the bill.
const prepLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40,
  keyGenerator: (req) => req.user.id,
  message: { message: "You've reached Prep's hourly limit. Take a short break and try again soon." },
});

router.post('/chat', requireAuth, prepLimiter, prepChat);

module.exports = router;
