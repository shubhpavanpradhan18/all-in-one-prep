const mongoose = require('mongoose');

// How a company's hiring test is actually structured: sections, question
// counts, time limits and topics. Powers the Companies page now, and the
// company-format mock tests later (Phase 3).
//
// Patterns change between hiring drives, so every entry keeps its sources
// and the date it was last checked. Counts are left empty where reports
// disagree rather than guessing.
const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true },          // "Numerical Ability"
  stage: { type: String },                         // "Foundation", "Round 1"
  questions: { type: String },                     // "20", "2–3", or empty if not fixed
  minutes: { type: String },                       // "25", "25 (shared)"
  topics: [{ type: String }],
  notes: { type: String },
  // Where to practise this section on the platform. Empty = not on the
  // platform yet (e.g. spoken English, game-based aptitude).
  practice: {
    module: { type: String },
    topic: { type: String },
  },
}, { _id: false });

const companyPatternSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true }, // "tcs-nqt"
  company: { type: String, required: true },            // "TCS" (matches Question.companyTags)
  testName: { type: String, required: true },           // "TCS NQT"
  roles: { type: String },                              // "Ninja, Digital, Prime"
  companyTier: { type: String, enum: ['A', 'B', 'C', 'D'] },
  totalTime: { type: String },
  negativeMarking: { type: String },
  summary: { type: String },
  sections: [sectionSchema],
  afterTest: { type: String },                          // interview rounds that follow
  sources: [{ title: String, url: String }],
  lastChecked: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('CompanyPattern', companyPatternSchema);
