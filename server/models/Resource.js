const mongoose = require('mongoose');

// Curated links only — we never store or re-host the actual video file,
// just the URL and metadata. Same module/companyTier tags as Question so
// the frontend can show a relevant video right on a question list page.
const resourceSchema = new mongoose.Schema({
  type: { type: String, enum: ['video', 'article'], default: 'video' },
  module: {
    type: String,
    enum: ['aptitude', 'dsa', 'cs_fundamentals', 'code_reading', 'system_design', 'business', 'mock_interview', 'hr_gd'],
    required: true,
  },
  topic: { type: String, trim: true },
  companyTier: { type: String, enum: ['A', 'B', 'C', 'D'] },

  title: { type: String, required: true, trim: true },
  url: { type: String, required: true, trim: true },
  source: { type: String, trim: true }, // e.g. "YouTube - Apna College"

  status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

resourceSchema.index({ module: 1, companyTier: 1, status: 1 });

module.exports = mongoose.model('Resource', resourceSchema);
