// Loads company patterns and the starter question bank into MongoDB.
//
//   npm run seed                       questions go to the Review queue (pending)
//   npm run seed -- --approve          publish them straight away
//   npm run seed -- --admin-email you@college.in
//
// Safe to run again: patterns are updated in place, and questions that
// already exist (same text) are skipped. Runs seed/verify.js first and
// stops if any check fails.

require('dotenv').config();
require('./verify'); // exits with an error if any question fails its checks

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Question = require('../models/Question');
const CompanyPattern = require('../models/CompanyPattern');
const questions = require('./index');
const patterns = require('./patterns');
const { toQuestionDoc } = require('./transform');

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  await connectDB();
  const approve = process.argv.includes('--approve');
  const adminEmail = argValue('--admin-email');

  const admin = adminEmail
    ? await User.findOne({ email: adminEmail.toLowerCase(), role: 'admin' })
    : await User.findOne({ role: 'admin' }).sort({ createdAt: 1 });
  if (!admin) {
    throw new Error(
      'No admin account found. Register on the site, set your role to "admin" in MongoDB Atlas, then run this again.'
    );
  }

  for (const p of patterns) {
    await CompanyPattern.findOneAndUpdate({ slug: p.slug }, p, { upsert: true, runValidators: true });
  }
  console.log(`Company patterns saved: ${patterns.length}`);

  let added = 0, skipped = 0;
  for (const q of questions) {
    if (await Question.exists({ questionText: q.questionText })) { skipped++; continue; }
    await Question.create(toQuestionDoc(q, { createdBy: admin._id, approve }));
    added++;
  }
  console.log(`Questions added: ${added}, already present: ${skipped}`);
  console.log(approve
    ? 'They are live for students now.'
    : 'They are waiting on the Review page. Approve each one after checking it.');
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
