const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const requireAuth = require('../middleware/auth');
const { me, updateMe, profileOptions, uploadPhoto, deletePhoto } = require('../controllers/userController');

// Slow down password guessing and mass sign-ups from one address.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
  skipSuccessfulRequests: true, skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many sign-in attempts. Wait 15 minutes and try again.' },
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many accounts created from this network. Try again in an hour.' },
});

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateMe);
router.get('/profile-options', requireAuth, profileOptions);
router.put('/me/photo', requireAuth, uploadPhoto);
router.delete('/me/photo', requireAuth, deletePhoto);

module.exports = router;
