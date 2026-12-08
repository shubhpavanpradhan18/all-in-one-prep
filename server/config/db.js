const mongoose = require('mongoose');

// Keeping this as one small function, called once from server.js.
// No retry/reconnect logic here on purpose — Mongoose 8+ handles
// reconnects internally, and over-engineering this early just adds
// code we'd have to maintain for no real benefit at this stage.
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set in .env');
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
