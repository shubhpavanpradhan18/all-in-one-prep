const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const {
  listResources,
  submitResource,
  listPending,
  reviewResource,
} = require('../controllers/resourceController');

router.use(requireAuth);

router.get('/', listResources);
router.post('/', requireRole('contributor', 'admin'), submitResource);
router.get('/pending', requireRole('admin'), listPending);
router.patch('/:id/review', requireRole('admin'), reviewResource);

module.exports = router;
