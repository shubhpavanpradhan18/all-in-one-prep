const mongoose = require('mongoose');

// One mock interview: the planned questions (with the points a strong
// answer covers, which never leave the server), every message in order,
// and the feedback report once it ends.
const itemSchema = new mongoose.Schema({
  key: String, area: String, prompt: String, lookFor: [String],
}, { _id: false });

const turnSchema = new mongoose.Schema({
  role: { type: String, enum: ['interviewer', 'candidate'], required: true },
  text: { type: String, default: '' },
  kind: { type: String, enum: ['question', 'follow_up', 'closing', 'answer', 'skip'], required: true },
  itemIndex: { type: Number, required: true },
  durationSec: { type: Number },
  at: { type: Date, default: Date.now },
}, { _id: false });

const interviewSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true },
  length: { type: String, enum: ['quick', 'standard'], required: true },
  company: { type: String },
  background: { type: String },          // what the student chose to share, kept only with this interview
  items: [itemSchema],
  current: { type: Number, default: 0 }, // index of the question being discussed
  answeredCount: { type: Number, default: 0 },
  followUps: [{ type: Boolean }],        // whether a follow-up was used on each question
  turns: [turnSchema],
  status: { type: String, enum: ['active', 'finished'], default: 'active' },
  report: { type: mongoose.Schema.Types.Mixed },
  startedAt: { type: Date, default: Date.now },
  finishedAt: { type: Date },
}, { timestamps: true });

interviewSessionSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
