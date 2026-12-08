const express = require('express');
const requireAuth = require('../middleware/auth');
const CompanyPattern = require('../models/CompanyPattern');

const router = express.Router();

router.use(requireAuth);

// Mass recruiters first (tier A), then up the tiers.
router.get('/', async (req, res) => {
  try {
    const patterns = await CompanyPattern.find().sort({ companyTier: 1, company: 1 });
    res.json(patterns);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch company patterns', error: err.message });
  }
});

module.exports = router;
