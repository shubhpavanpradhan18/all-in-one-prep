const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },

  // student            - attempt questions, track own progress
  // contributor        - everything a student can do, plus submit questions/resources (go to 'pending')
  // placement_officer  - faculty or placement cell volunteers: class analytics, drives and announcements
  // admin              - everything, plus approve/reject submissions and manage users' roles
  role: {
    type: String,
    enum: ['student', 'contributor', 'placement_officer', 'admin'],
    default: 'student',
  },

  // Which roles the student is preparing for; changes the home page and readiness.
  track: { type: String, enum: ['technical', 'non_technical'], default: 'technical' },
  batch: { type: String, trim: true },       // e.g. "MCA 2026-28"
  collegeId: { type: String, trim: true },   // roll no. / registration no.
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
