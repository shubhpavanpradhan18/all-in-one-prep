// Edge cases found in the pre-deployment bug hunt. Each test here covers a
// bug that was fixed, so it can't come back unnoticed. No database: model
// calls are replaced with small stubs where a route needs one.

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { submissionError } = require('../controllers/questionController');
const { cleanResumeFeedback } = require('../controllers/resumeController');
const { cleanSeconds } = require('../controllers/codeController');
const { isLanguage } = require('../utils/judge');
const { withLock, finish } = require('../controllers/mockController');
const { driveInput } = require('../controllers/placementController');
const P = require('../utils/placement');
const MockAttempt = require('../models/MockAttempt');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

const token = jwt.sign({ id: '64b000000000000000000001', role: 'student' }, process.env.JWT_SECRET);
const auth = { Authorization: `Bearer ${token}` };

// ---------------------------------------------------------------- sign-up and sign-in
test('auth: odd input gets a clear 400, never a crash', async () => {
  const cases = [
    ['/api/auth/register', { name: 'A', email: { $ne: null }, password: 'password1' }],
    ['/api/auth/register', { name: 'A', email: 'not-an-email', password: 'password1' }],
    ['/api/auth/register', { name: ['A'], email: 'a@b.co', password: 'password1' }],
    ['/api/auth/register', { name: 'A', email: 'a@b.co', password: 12345678 }],
    ['/api/auth/register', { name: 'A', email: 'a@b.co', password: 'x'.repeat(200) }],
    ['/api/auth/register', { name: '   ', email: 'a@b.co', password: 'password1' }],
    ['/api/auth/login', { email: ['a@b.co'], password: 'x' }],
    ['/api/auth/login', { email: 'a@b.co', password: { $gt: '' } }],
  ];
  for (const [url, body] of cases) {
    const r = await request(app).post(url).send(body);
    assert.equal(r.status, 400, `${url} ${JSON.stringify(body)}`);
    assert.ok(r.body.message);
  }
  const noBody = await request(app).post('/api/auth/login');
  assert.equal(noBody.status, 400);
});

test('requests with no body do not crash handlers', async () => {
  const r = await request(app).post('/api/prep/chat').set(auth);
  assert.equal(r.status, 400);
});

// ---------------------------------------------------------------- bad ids
test('bad ids answer 404, not a server error', async () => {
  const MA = MockAttempt.findOne;
  MockAttempt.findOne = () => ({ select: async () => null });
  try {
    assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: 'nope', answerGiven: 'A' })).status, 404);
    assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: { $gt: '' }, answerGiven: 'A' })).status, 404);
    assert.equal((await request(app).get('/api/users/nope/photo').set(auth)).status, 404);
    assert.equal((await request(app).get('/api/mock/attempts/nope').set(auth)).status, 404);
    assert.equal((await request(app).get('/api/interviews/nope').set(auth)).status, 404);
    assert.equal((await request(app).get('/api/communication/nope').set(auth)).status, 404);
  } finally { MockAttempt.findOne = MA; }
});

test('attempts: pending questions cannot be answered, answers must be text', async () => {
  const QF = Question.findOne, MA = MockAttempt.findOne, AC = Attempt.create;
  const id = '64b0000000000000000000aa';
  const doc = { _id: id, module: 'aptitude', topic: 'Ratios', type: 'mcq', correctAnswer: '4', explanation: 'x', status: 'pending' };
  Question.findOne = async (f) => (String(f._id) === id && (!f.status || f.status === doc.status) ? doc : null);
  MockAttempt.findOne = () => ({ select: async () => null });
  const saved = [];
  Attempt.create = async (d) => { saved.push(d); return { toObject: () => d }; };
  try {
    assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: id, answerGiven: '4' })).status, 404);
    doc.status = 'approved';
    assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: id })).status, 400);
    assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: id, answerGiven: ['4'] })).status, 400);
    const ok = await request(app).post('/api/attempts').set(auth).send({ questionId: id, answerGiven: '4', timeTakenSec: -50 });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.isCorrect, true);
    assert.equal(saved[0].timeTakenSec, undefined, 'a negative time is dropped');
  } finally { Question.findOne = QF; MockAttempt.findOne = MA; Attempt.create = AC; }
});

// ---------------------------------------------------------------- code runner
test('code runner: only real language keys are accepted', () => {
  for (const k of ['python', 'cpp', 'java', 'c', 'javascript']) assert.ok(isLanguage(k));
  for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty', '', null, undefined, 42]) assert.ok(!isLanguage(k), String(k));
  assert.equal(cleanSeconds('12.4'), 12);
  assert.equal(cleanSeconds(-1), undefined);
  assert.equal(cleanSeconds(1e9), undefined);
  assert.equal(cleanSeconds('abc'), undefined);
});

// ---------------------------------------------------------------- contributor questions
test('submitted questions: MCQ answer must be an option, coding needs tests', () => {
  const base = { module: 'aptitude', topic: 'Ratios', type: 'mcq', companyTier: 'A', questionText: 'Q?' };
  assert.equal(submissionError({ ...base, options: ['1', '2'], correctAnswer: '2' }), null);
  assert.match(submissionError({ ...base, options: ['1', '2'], correctAnswer: '3' }), /one of the options/);
  assert.match(submissionError({ ...base, options: ['1'], correctAnswer: '1' }), /between 2 and 6/);
  assert.match(submissionError({ ...base, options: ['1', '1'], correctAnswer: '1' }), /same/);
  assert.match(submissionError({ ...base, options: ['1', ''], correctAnswer: '1' }), /needs some text/);
  assert.match(submissionError({ ...base, options: 'abc', correctAnswer: 'a' }), /needs some text/);
  assert.match(submissionError({ ...base, questionText: '  ', options: ['1', '2'], correctAnswer: '1' }), /Write the question/);
  const trimmed = { ...base, options: [' 1 ', '2'], correctAnswer: '1 ' };
  assert.equal(submissionError(trimmed), null);
  assert.deepEqual(trimmed.options, ['1', '2']);
  assert.equal(trimmed.correctAnswer, '1');
  const coding = { ...base, module: 'dsa', type: 'coding' };
  assert.match(submissionError(coding), /test case/);
  assert.match(submissionError({ ...coding, testCases: [{ input: '1' }] }), /expected output/);
  assert.equal(submissionError({ ...coding, testCases: [{ input: '1', expectedOutput: '1' }] }), null);
});

// ---------------------------------------------------------------- resume AI reply
test('resume: any AI reply shape becomes something the page can show', () => {
  assert.equal(cleanResumeFeedback(null), null);
  assert.equal(cleanResumeFeedback('text'), null);
  assert.equal(cleanResumeFeedback({}), null);
  const fb = cleanResumeFeedback({
    overallScore: '140', summary: { nested: true }, strengths: 'one string', improvements: ['Tighten the summary', { section: 'Skills', issue: 'Too long', suggestion: { x: 1 } }, null],
    missingKeywords: ['SQL', 'SQL', 7, 'React'],
  });
  assert.equal(fb.overallScore, 100);
  assert.equal(fb.summary, '');
  assert.deepEqual(fb.strengths, []);
  assert.deepEqual(fb.improvements, [
    { section: 'General', issue: 'Tighten the summary', suggestion: '' },
    { section: 'Skills', issue: 'Too long', suggestion: '' },
  ]);
  assert.deepEqual(fb.missingKeywords, ['SQL', 'React']);
});

test('resume: a file that is not really a PDF is refused politely', async () => {
  const r = await request(app).post('/api/resume/check').set(auth)
    .attach('resume', Buffer.from('hello, not a pdf'), { filename: 'cv.pdf', contentType: 'application/pdf' });
  assert.equal(r.status, 422);
  assert.match(r.body.message, /not a valid PDF/);
  const broken = await request(app).post('/api/resume/check').set(auth)
    .attach('resume', Buffer.from('%PDF-1.4\ngarbage garbage'), { filename: 'cv.pdf', contentType: 'application/pdf' });
  assert.equal(broken.status, 422);
});

// ---------------------------------------------------------------- mock tests
test('locks: work for one key runs in order, and id case does not matter', async () => {
  const order = [];
  const slow = (tag, ms) => () => new Promise((r) => setTimeout(() => { order.push(tag); r(tag); }, ms));
  await Promise.all([
    withLock('64B00000000000000000000A', slow('first', 30)),
    withLock('64b00000000000000000000a', slow('second', 1)),
    withLock('other', slow('unrelated', 5)),
  ]);
  assert.deepEqual(order.filter((x) => x !== 'unrelated'), ['first', 'second']);
  // A failing job doesn't block the next one.
  await assert.rejects(withLock('k', async () => { throw new Error('boom'); }));
  assert.equal(await withLock('k', async () => 'after'), 'after');
});

test('mock tests: finishing twice at the same moment records answers once', async () => {
  const UO = MockAttempt.updateOne, QF = Question.find, IM = Attempt.insertMany;
  const qid = '64b0000000000000000000bb';
  let stored = 'active';
  MockAttempt.updateOne = async (filter, update) => {
    if (stored !== filter.status) return { modifiedCount: 0 };
    stored = update.$set.status;
    return { modifiedCount: 1 };
  };
  Question.find = () => ({ select: async () => [{ _id: qid, module: 'aptitude', topic: 'Ratios', type: 'mcq', correctAnswer: '4' }] });
  let inserted = 0;
  Attempt.insertMany = async (rows) => { inserted += rows.length; };
  const make = () => new MockAttempt({
    userId: '64b000000000000000000001', slug: 's', company: 'C', testName: 'T', length: 'quick', status: 'active',
    sections: [{ name: 'A', kind: 'mcq', minutes: 10, questionIds: [qid], answers: [{ questionId: qid, answer: '4' }] }],
  });
  try {
    const a = make(), b = make();
    b._id = a._id;
    await Promise.all([finish(a), finish(b)]);
    assert.equal(inserted, 1, 'the answer is recorded once');
    assert.equal(a.status, 'finished');
    assert.equal(b.status, 'finished');
    assert.equal(a.marks, 1);
  } finally { MockAttempt.updateOne = UO; Question.find = QF; Attempt.insertMany = IM; }
});

// ---------------------------------------------------------------- placement cell
test('placement: drive dates and links are checked, CSV cells are safe', () => {
  assert.ok(driveInput({ company: 'TCS', role: 'Dev', driveDate: null }).error);
  assert.ok(driveInput({ company: 'TCS', role: 'Dev', driveDate: '2027-01-10', link: `https://x.com/${'a'.repeat(600)}` }).error);
  assert.ok(driveInput({ company: 'TCS', role: 'Dev', driveDate: '2027-01-10', link: 'javascript:alert(1)' }).error);
  assert.ok(driveInput({ company: 'TCS', role: 'Dev', driveDate: '2027-01-10' }).value);
  const row = {
    name: '\t=cmd', email: 'a@b.co', collegeId: '', batch: '', degree: '', gradYear: null, cgpa: null, targetRoles: [], readiness: 0, band: 'Not started',
    attempts: 0, accuracyPct: null, modules: Object.fromEntries(P.MODULES.map((m) => [m, { accuracyPct: null }])), mockCount: 0, interviewCount: 0, commCount: 0, track: 'technical', lastActive: null,
  };
  const line = P.toCsv([row]).split('\n')[1];
  assert.ok(line.startsWith("'\t=cmd"), line);
});
