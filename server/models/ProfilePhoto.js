const mongoose = require('mongoose');

// A student's profile photo, kept in its own collection so user lookups stay
// small. Stored in MongoDB rather than on disk because free hosting (Render)
// wipes uploaded files on every restart.
const profilePhotoSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  data: { type: Buffer, required: true },
  contentType: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('ProfilePhoto', profilePhotoSchema);
