require('dotenv').config();
const { checkEnv } = require('./config/env');

const { problems, warnings } = checkEnv();
warnings.forEach((w) => console.warn(`Note: ${w}`));
if (problems.length) {
  problems.forEach((p) => console.error(`Setting missing: ${p}`));
  process.exit(1);
}

const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    // Hosts stop the app with SIGTERM on every deploy; finish open requests first.
    const stop = () => server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
