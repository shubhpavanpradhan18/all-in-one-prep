// Makes an existing account an admin. The very first admin can't be made
// through the website on purpose, so run this once after signing up:
//
//   npm run make-admin -- you@college.in
//
// It uses MONGO_URI from server/.env, so point that at your Atlas database.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function main() {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email) throw new Error('Give the email of an account that already exists: npm run make-admin -- you@college.in');
  await connectDB();
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account with the email ${email}. Sign up on the site first.`);
  if (user.role === 'admin') { console.log(`${user.name} is already an admin.`); return; }
  user.role = 'admin';
  await user.save();
  console.log(`${user.name} (${email}) is now an admin. Sign out and back in on the site to see admin pages.`);
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
