const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const requireAuth = require('../middleware/auth');
const { me, updateMe } = require('../controllers/userController');

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateMe);

module.exports = router;
