const mongoose = require('mongoose');

// A campus placement drive posted by the placement cell. Students in the
// listed batches (or everyone, if none are listed) see it on their home page
// until the drive date has passed.
const driveSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true, maxlength: 80 },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  package: { type: String, trim: true, maxlength: 60 },        // e.g. "4.5 LPA"
  eligibility: { type: String, trim: true, maxlength: 400 },   // e.g. "60% throughout, no active backlogs"
  batches: [{ type: String, trim: true }],                     // normalised batch names; empty = all
  driveDate: { type: Date, required: true },
  applyBy: { type: Date },
  link: { type: String, trim: true, maxlength: 500 },
  details: { type: String, trim: true, maxlength: 1500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

driveSchema.index({ driveDate: 1 });

module.exports = mongoose.model('Drive', driveSchema);
