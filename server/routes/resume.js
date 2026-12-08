const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');
const { checkResume } = require('../controllers/resumeController');

const router = express.Router();

// Memory storage: the PDF is held in RAM for this one request and never
// written to disk or the database.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB is plenty for a resume
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are accepted'));
  },
});

// Each AI resume check costs money on the AI provider, so cap it per student.
const resumeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => req.user.id,
  message: { message: 'You can check up to 5 resumes an hour. Try again later.' },
});

router.post('/check', requireAuth, resumeLimiter, (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });
}, checkResume);

module.exports = router;
