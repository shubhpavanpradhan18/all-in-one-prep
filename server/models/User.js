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
  batch: { type: String, trim: true },

  // Profile (all optional). See utils/profile.js for the allowed values.
  headline: { type: String, trim: true },
  degree: { type: String, trim: true },
  specialisation: { type: String, trim: true },
  college: { type: String, trim: true },
  gradYear: { type: Number },
  cgpa: { type: Number },                    // out of 10; shared with the placement cell for drive eligibility
  targetRoles: [{ type: String }],
  skills: [{ type: String }],
  links: { linkedin: String, github: String, portfolio: String },
  avatar: {
    kind: { type: String, enum: ['initials', 'photo', 'character'], default: 'initials' },
    character: { type: mongoose.Schema.Types.Mixed },
  },
  photoVersion: { type: Number },             // set when a photo is uploaded; changes bust the browser's cache       // e.g. "MCA 2026-28"
  collegeId: { type: String, trim: true },   // roll no. / registration no.
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
