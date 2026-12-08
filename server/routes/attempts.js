const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const { recordAttempt, getMyProgress, getMyWeakTopics, getMyActivity, getMyTopics } = require('../controllers/attemptController');

router.use(requireAuth);

router.post('/', recordAttempt);
router.get('/progress', getMyProgress);
router.get('/weak-topics', getMyWeakTopics);
router.get('/activity', getMyActivity);
router.get('/topics', getMyTopics);

module.exports = router;
