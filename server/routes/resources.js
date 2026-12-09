const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
// Roles are read from the database on each request, so a promotion works
// at once and a removed admin loses access at once (not when the token expires).
const requireRole = require('../middleware/requireCurrentRole');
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
