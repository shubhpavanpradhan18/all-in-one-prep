const mongoose = require('mongoose');

// Every answer a student submits, ever. This is intentionally the only
// "activity" table in the system — streaks, accuracy %, and per-topic weak
// spots are all computed from this via aggregation (see progressController),
// rather than kept as separately-updated counters that could drift out of
// sync with the raw data.
const attemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  module: { type: String, required: true }, // denormalized from Question so
                                             // aggregation doesn't need a $lookup
  topic: { type: String },                   // same reason — powers weak-topic detection
  answerGiven: { type: String },
  isCorrect: { type: Boolean, required: true },
  timeTakenSec: { type: Number },
  attemptedAt: { type: Date, default: Date.now },
});

attemptSchema.index({ userId: 1, module: 1 });

module.exports = mongoose.model('Attempt', attemptSchema);
