const mongoose = require('mongoose');

// One sitting of a company mock test. Sections run one after another, each
// with its own timer kept by the server: a section's deadline is fixed when
// it starts, and anything sent after it (plus a few seconds of grace) is
// refused. If the student leaves, the clock keeps running, as in the real test.
const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  answer: { type: String },          // MCQ option text
  flagged: { type: Boolean, default: false },
  // Coding: the best submission so far.
  language: { type: String },
  code: { type: String },
  passed: { type: Number },
  total: { type: Number },
  verdict: { type: String },
  answeredAt: { type: Date },
}, { _id: false });

const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  kind: { type: String, enum: ['mcq', 'coding'], required: true },
  minutes: { type: Number, required: true },
  questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  answers: [answerSchema],
  startedAt: { type: Date },
  deadline: { type: Date },
  submittedAt: { type: Date },
  timedOut: { type: Boolean, default: false },
}, { _id: false });

const mockAttemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  slug: { type: String, required: true },
  company: { type: String, required: true },
  testName: { type: String, required: true },
  length: { type: String, enum: ['full', 'quick'], required: true },
  status: { type: String, enum: ['active', 'finished'], default: 'active' },
  current: { type: Number, default: 0 },
  sections: [sectionSchema],
  notIncluded: [{ type: String }],
  startedAt: { type: Date, default: Date.now },
  finishedAt: { type: Date },
  marks: { type: Number },
  maxMarks: { type: Number },
}, { timestamps: true });

mockAttemptSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('MockAttempt', mockAttemptSchema);
