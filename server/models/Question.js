const mongoose = require('mongoose');

// One collection for aptitude + DSA + CS fundamentals, distinguished by
// `module` and `type`. Deliberately not three separate collections —
// they're the same shape, and splitting them would mean three near-identical
// route files and three places to fix the same bug.
const questionSchema = new mongoose.Schema({
  module: {
    type: String,
    enum: ['aptitude', 'dsa', 'cs_fundamentals'],
    required: true,
  },
  topic: { type: String, required: true, trim: true },     // e.g. "DBMS", "Graphs"
  subtopic: { type: String, trim: true },                   // e.g. "Normalization"

  type: { type: String, enum: ['mcq', 'coding'], required: true },

  // companyTier replaces a vague easy/medium/hard label — see the tiering
  // doc we agreed on: A = mass recruiters, B = mid-tier, C = product/startup,
  // D = FAANG/top-tier. Difficulty only means something when it's anchored
  // to who actually asks it.
  companyTier: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
  companyTags: [{ type: String, trim: true }],  // e.g. ["TCS", "Infosys"], can be empty

  questionText: { type: String, required: true },

  // MCQ-only fields
  options: [{ type: String }],
  correctAnswer: { type: String },
  explanation: { type: String },

  // Coding (DSA)-only fields — unused in Phase 1 UI but defined now so the
  // Judge0 integration in Phase 2 doesn't need a schema migration.
  codeTemplate: { type: String },
  testCases: [{
    input: String,
    expectedOutput: String,
  }],

  // Crowdsourcing + quality-control fields
  status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'pending' },
  source: { type: String, enum: ['ai-generated', 'crowdsourced', 'curated'], required: true },
  verified: { type: Boolean, default: false },
  verifiedSource: { type: String, enum: ['past-interview-experience', 'known-pattern', 'senior-confirmed'] },
  lastConfirmedDate: { type: Date },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

// Every list/filter view in the app queries by these three together
// (module + companyTier + status='approved'), so a compound index here
// keeps that fast as the bank grows instead of scanning the whole collection.
questionSchema.index({ module: 1, companyTier: 1, status: 1 });

module.exports = mongoose.model('Question', questionSchema);
