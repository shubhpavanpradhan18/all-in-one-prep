const mongoose = require('mongoose');

// A short notice from the placement cell, for everyone or one batch.
const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 1500 },
  batch: { type: String, trim: true, default: '' },   // normalised batch name; '' = all students
  pinned: { type: Boolean, default: false },
  expiresAt: { type: Date },                          // hidden from students after this
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
