const express = require('express');
const requireAuth = require('../middleware/auth');
const c = require('../controllers/designController');

const router = express.Router();
router.use(requireAuth);
router.get('/cases', c.listCases);
router.get('/cases/:slug', c.getCase);

module.exports = router;
