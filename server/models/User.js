const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },

  // Three roles only, matching the permissions table we locked in:
  // student   - attempt questions, track own progress
  // contributor - everything a student can do, plus submit questions/resources (go to 'pending')
  // admin     - everything, plus approve/reject submissions and manage mock tests/users
  role: {
    type: String,
    enum: ['student', 'contributor', 'admin'],
    default: 'student',
  },

  batch: { type: String, trim: true },       // e.g. "MCA 2026-28"
  collegeId: { type: String, trim: true },   // roll no. / registration no.
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
