const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const requireAuth = require('../middleware/auth');
const { me, updateMe, profileOptions, uploadPhoto, deletePhoto } = require('../controllers/userController');

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateMe);
router.get('/profile-options', requireAuth, profileOptions);
router.put('/me/photo', requireAuth, uploadPhoto);
router.delete('/me/photo', requireAuth, deletePhoto);

module.exports = router;
