const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const { recordAttempt, getMyProgress, getMyWeakTopics } = require('../controllers/attemptController');

router.use(requireAuth);

router.post('/', recordAttempt);
router.get('/progress', getMyProgress);
router.get('/weak-topics', getMyWeakTopics);

module.exports = router;
