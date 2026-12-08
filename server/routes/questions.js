const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const {
  listQuestions,
  listTopics,
  submitQuestion,
  listPending,
  listPendingTemplates,
  reviewQuestion,
  reviewTemplate,
} = require('../controllers/questionController');

// All question routes require login: even browsing the bank needs an account.
router.use(requireAuth);

router.get('/', listQuestions);                                     // any logged-in user
router.get('/topics', listTopics);                                   // any logged-in user
router.post('/', requireRole('contributor', 'admin'), submitQuestion);
router.get('/pending', requireRole('admin'), listPending);
router.get('/pending-templates', requireRole('admin'), listPendingTemplates);
router.patch('/templates/:templateId/review', requireRole('admin'), reviewTemplate);
router.patch('/:id/review', requireRole('admin'), reviewQuestion);

module.exports = router;
