const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const {
  listQuestions,
  submitQuestion,
  listPending,
  reviewQuestion,
} = require('../controllers/questionController');

// All question routes require login — matches the "login required from
// day one" decision, so even browsing the bank needs an account.
router.use(requireAuth);

router.get('/', listQuestions);                                   // any logged-in user
router.post('/', requireRole('contributor', 'admin'), submitQuestion);
router.get('/pending', requireRole('admin'), listPending);
router.patch('/:id/review', requireRole('admin'), reviewQuestion);

module.exports = router;
