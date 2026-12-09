const express = require('express');
const requireAuth = require('../middleware/auth');
const requireCurrentRole = require('../middleware/requireCurrentRole');
const c = require('../controllers/userController');

const router = express.Router();
router.use(requireAuth, requireCurrentRole('admin'));
router.get('/users', c.listUsers);
router.patch('/users/:id/role', c.setRole);

module.exports = router;
