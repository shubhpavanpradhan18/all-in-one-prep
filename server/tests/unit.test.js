// DB-free unit tests — these run anywhere, no MongoDB binary needed, which
// matters because this sandbox can't download one. The full integration
// smoke test (tests/smoke.test.js) covers the end-to-end flow and should be
// run on a machine/CI with normal internet access.

process.env.JWT_SECRET = 'test-secret-not-for-production';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { isAnswerCorrect } = require('../utils/grading');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// --- grading logic ---

test('isAnswerCorrect: correct MCQ answer', () => {
  const question = { type: 'mcq', correctAnswer: 'B' };
  assert.equal(isAnswerCorrect(question, 'B'), true);
});

test('isAnswerCorrect: wrong MCQ answer', () => {
  const question = { type: 'mcq', correctAnswer: 'B' };
  assert.equal(isAnswerCorrect(question, 'C'), false);
});

test('isAnswerCorrect: coding questions are never graded here (the code runner does it)', () => {
  const question = { type: 'coding', correctAnswer: undefined };
  assert.equal(isAnswerCorrect(question, 'any code here'), false);
});

// --- requireAuth middleware ---

function mockRes() {
  const res = {};
  res.statusCode = null;
  res.body = null;
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
}

test('requireAuth: rejects missing Authorization header', () => {
  const req = { headers: {} };
  const res = mockRes();
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('requireAuth: rejects malformed token', () => {
  const req = { headers: { authorization: 'Bearer not-a-real-token' } };
  const res = mockRes();
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('requireAuth: accepts valid token and attaches req.user', () => {
  const token = jwt.sign({ id: 'abc123', role: 'student' }, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = mockRes();
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, 'abc123');
  assert.equal(req.user.role, 'student');
});

// --- requireRole middleware ---

test('requireRole: blocks a role not in the allowed list', () => {
  const req = { user: { role: 'student' } };
  const res = mockRes();
  let nextCalled = false;
  requireRole('admin')(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test('requireRole: allows a role in the allowed list', () => {
  const req = { user: { role: 'admin' } };
  const res = mockRes();
  let nextCalled = false;
  requireRole('admin', 'contributor')(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
});

test('requireRole: rejects when req.user is missing (auth middleware skipped)', () => {
  const req = {};
  const res = mockRes();
  let nextCalled = false;
  requireRole('admin')(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

// --- resource link safety ---

const { isSafeUrl } = require('../controllers/resourceController');

test('isSafeUrl: accepts normal web links', () => {
  assert.equal(isSafeUrl('https://www.youtube.com/watch?v=abc'), true);
  assert.equal(isSafeUrl('http://example.com/article'), true);
});

test('isSafeUrl: blocks javascript: links and junk', () => {
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>x</script>'), false);
  assert.equal(isSafeUrl('not a url'), false);
  assert.equal(isSafeUrl(undefined), false);
});

// --- seed content fits the real database schemas ---
// validateSync() runs Mongoose's own validation without a database, so a
// seed entry with a bad enum, missing field or wrong type fails here
// instead of half-way through seeding someone's Atlas cluster.

const mongoose = require('mongoose');
const Question = require('../models/Question');
const CompanyPattern = require('../models/CompanyPattern');
const seedQuestions = require('../seed/index');
const seedPatterns = require('../seed/patterns');
const { toQuestionDoc } = require('../seed/transform');

test('every seed question passes the Question schema', () => {
  const createdBy = new mongoose.Types.ObjectId();
  for (const q of seedQuestions) {
    const doc = new Question(toQuestionDoc(q, { createdBy }));
    const err = doc.validateSync();
    assert.equal(err, undefined, `${q.topic}: ${err && err.message}`);
    assert.equal(doc.status, 'pending');
    assert.equal(doc.verified, false);
  }
});

test('seed transform drops the verification helpers', () => {
  const coding = seedQuestions.find((q) => q.type === 'coding');
  const doc = toQuestionDoc(coding, { createdBy: new mongoose.Types.ObjectId(), approve: true });
  assert.equal(doc.status, 'approved');
  for (const k of ['solve', 'brute', 'randomInput', 'check', 'run', 'tests']) assert.equal(doc[k], undefined);
  assert.ok(doc.testCases.length >= 3);
});

test('every company pattern passes the CompanyPattern schema', () => {
  for (const p of seedPatterns) {
    const err = new CompanyPattern(p).validateSync();
    assert.equal(err, undefined, `${p.slug}: ${err && err.message}`);
  }
});

// --- daily activity and streaks ---
const { computeStreaks, dayKey, shiftDay } = require('../utils/activity');

test('dayKey: uses the college time zone, not UTC', () => {
  // 20:00 UTC on 9 Dec is 01:30 on 10 Dec in India.
  assert.equal(dayKey(new Date('2026-12-09T20:00:00Z'), 'Asia/Kolkata'), '2026-12-10');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
});

test('computeStreaks: counts back from today, or yesterday if today is empty', () => {
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-06', '2026-12-07', '2026-12-08'];
  assert.deepEqual(computeStreaks(days, '2026-12-08'), { current: 3, best: 3 });
  assert.deepEqual(computeStreaks(days, '2026-12-09'), { current: 3, best: 3 }); // not broken yet
  assert.deepEqual(computeStreaks(days, '2026-12-10'), { current: 0, best: 3 }); // missed a full day
  assert.deepEqual(computeStreaks([], '2026-12-10'), { current: 0, best: 0 });
  assert.deepEqual(computeStreaks(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01'), { current: 5, best: 5 });
});
