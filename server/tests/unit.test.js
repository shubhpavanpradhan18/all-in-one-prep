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

test('isAnswerCorrect: coding question always false (Judge0 not wired up yet)', () => {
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
