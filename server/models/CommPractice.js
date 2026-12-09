const mongoose = require('mongoose');

// One communication practice: a JAM talk, an email, or a group discussion.
// The student's own words are kept so they can review them; the placement
// cell only ever sees the kind, topic and score.
const turnSchema = new mongoose.Schema({
  speaker: { type: String, required: true }, // 'student', 'Moderator' or a participant's name
  text: { type: String, required: true },
}, { _id: false });

const commPracticeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['jam', 'email', 'gd'], required: true },
  taskIndex: { type: Number, required: true },   // index into the topic bank for this kind
  topic: { type: String, required: true },
  status: { type: String, enum: ['active', 'finished'], default: 'finished' },
  text: { type: String },                        // JAM and email: what the student wrote or said
  seconds: { type: Number },
  turns: [turnSchema],                           // group discussions only
  report: { type: mongoose.Schema.Types.Mixed },
  overall: { type: Number },                     // 1-10, copied from the report for quick queries
}, { timestamps: true });

commPracticeSchema.index({ userId: 1, kind: 1, createdAt: -1 });

module.exports = mongoose.model('CommPractice', commPracticeSchema);
