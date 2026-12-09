// End-to-end smoke test for Phase 1: register -> promote to admin (direct
// DB write, since there's no self-service admin route by design) -> submit
// a question as admin -> confirm it's hidden until approved -> approve it
// -> confirm a student now sees it -> record an attempt -> check progress.
//
// Run with: node --test tests/smoke.test.js
// Uses an in-memory MongoDB (mongodb-memory-server), so this needs no real
// Atlas connection and leaves no data behind.

process.env.JWT_SECRET = 'test-secret-not-for-production';
process.env.NODE_ENV = 'test'; // turns off the sign-up rate limit for this file

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../app');
const User = require('../models/User');

let mongod;

// TEST_MONGO_URI points the tests at a database you already run (a local
// mongod or a throwaway Atlas database). It must be empty: the tests drop it.
test.before(async () => {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
});

test.after(async () => {
  if (process.env.TEST_MONGO_URI) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('full Phase 1 flow: register, approve question, attempt, progress', async () => {
  // 1. Register a student
  const studentRes = await request(app).post('/api/auth/register').send({
    name: 'Test Student',
    email: 'student@test.com',
    password: 'password123',
  });
  assert.equal(studentRes.status, 201);
  assert.equal(studentRes.body.user.role, 'student'); // confirms role can't be self-assigned
  const studentToken = studentRes.body.token;

  // 2. Register a would-be admin, then promote via direct DB write —
  // there's no API route for this on purpose; the very first admin has to
  // be bootstrapped by whoever controls the database, not by an HTTP call.
  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Test Admin',
    email: 'admin@test.com',
    password: 'password123',
  });
  await User.findByIdAndUpdate(adminRes.body.user.id, { role: 'admin' });
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.com',
    password: 'password123',
  });
  const adminToken = adminLogin.body.token;
  assert.equal(adminLogin.body.user.role, 'admin');

  // 3. Admin submits a question — lands as 'pending' even for an admin
  const submitRes = await request(app)
    .post('/api/questions')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      module: 'cs_fundamentals',
      topic: 'DBMS',
      type: 'mcq',
      companyTier: 'A',
      questionText: 'What does ACID stand for in databases?',
      options: ['Atomicity, Consistency, Isolation, Durability', 'A made-up acronym', 'None of these'],
      correctAnswer: 'Atomicity, Consistency, Isolation, Durability',
      source: 'curated',
    });
  assert.equal(submitRes.status, 201);
  assert.equal(submitRes.body.status, 'pending');
  const questionId = submitRes.body._id;

  // 4. Student should NOT see it yet — only approved content is listed
  const listBeforeApproval = await request(app)
    .get('/api/questions?module=cs_fundamentals')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(listBeforeApproval.body.total, 0);
  assert.equal(listBeforeApproval.body.questions.length, 0);

  // 5. A student (not admin) must not be able to approve it
  const forbiddenReview = await request(app)
    .patch(`/api/questions/${questionId}/review`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ decision: 'approved' });
  assert.equal(forbiddenReview.status, 403);

  // 6. Admin approves it
  const reviewRes = await request(app)
    .patch(`/api/questions/${questionId}/review`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ decision: 'approved' });
  assert.equal(reviewRes.status, 200);
  assert.equal(reviewRes.body.status, 'approved');

  // 7. Now the student sees it, but without the answer
  const listAfterApproval = await request(app)
    .get('/api/questions?module=cs_fundamentals')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(listAfterApproval.body.total, 1);
  assert.equal(listAfterApproval.body.questions[0].correctAnswer, undefined);

  // 8. Student attempts it correctly
  const attemptRes = await request(app)
    .post('/api/attempts')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      questionId,
      answerGiven: 'Atomicity, Consistency, Isolation, Durability',
      timeTakenSec: 12,
    });
  assert.equal(attemptRes.status, 201);
  assert.equal(attemptRes.body.isCorrect, true);
  // The answer is revealed only after attempting
  assert.equal(attemptRes.body.correctAnswer, 'Atomicity, Consistency, Isolation, Durability');

  // 9. Progress aggregation reflects it
  const progressRes = await request(app)
    .get('/api/attempts/progress')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(progressRes.status, 200);
  const csStats = progressRes.body.find((s) => s.module === 'cs_fundamentals');
  assert.equal(csStats.totalAttempts, 1);
  assert.equal(csStats.correctAttempts, 1);
  assert.equal(csStats.accuracyPct, 100);
});

test('weak topics + Prep chat use the student\'s real attempt data', async () => {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Weak Topic Student', email: 'weak@test.com', password: 'password123',
  });
  const token = reg.body.token;
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'admin' });
  const adminToken = (await request(app).post('/api/auth/login').send({
    email: 'weak@test.com', password: 'password123',
  })).body.token;

  // One approved OS question, answered wrongly 3 times -> OS becomes a weak topic
  const q = await request(app).post('/api/questions').set('Authorization', `Bearer ${adminToken}`).send({
    module: 'cs_fundamentals', topic: 'Operating Systems', type: 'mcq', companyTier: 'A',
    questionText: 'Which scheduling algorithm can cause starvation?',
    options: ['Round Robin', 'Shortest Job First', 'FCFS'], correctAnswer: 'Shortest Job First',
    source: 'curated',
  });
  await request(app).patch(`/api/questions/${q.body._id}/review`)
    .set('Authorization', `Bearer ${adminToken}`).send({ decision: 'approved' });
  for (let i = 0; i < 3; i++) {
    await request(app).post('/api/attempts').set('Authorization', `Bearer ${token}`)
      .send({ questionId: q.body._id, answerGiven: 'FCFS' });
  }

  const weak = await request(app).get('/api/attempts/weak-topics').set('Authorization', `Bearer ${token}`);
  assert.equal(weak.body[0].topic, 'Operating Systems');
  assert.equal(weak.body[0].accuracyPct, 0);

  // Fake AI provider, so we can check Prep's prompt contains that weak topic
  process.env.LLM_BASE_URL = 'https://fake-provider.test/v1';
  process.env.LLM_API_KEY = 'fake-key';
  process.env.LLM_MODEL = 'fake-model';
  const realFetch = global.fetch;
  let sentSystemPrompt = '';
  global.fetch = async (url, options) => {
    sentSystemPrompt = JSON.parse(options.body).messages[0].content;
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Focus on OS scheduling.' } }] }) };
  };
  try {
    const chatRes = await request(app).post('/api/prep/chat').set('Authorization', `Bearer ${token}`)
      .send({ messages: [{ role: 'user', content: 'What should I study next?' }], context: { page: 'dashboard' } });
    assert.equal(chatRes.status, 200);
    assert.equal(chatRes.body.reply, 'Focus on OS scheduling.');
    assert.match(sentSystemPrompt, /Operating Systems \(cs_fundamentals\): 0%/);
    assert.match(sentSystemPrompt, /Student: Weak Topic Student/);
  } finally {
    global.fetch = realFetch;
  }
});

test('a contributor cannot self-approve or self-verify a submission', async () => {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Contrib', email: 'contrib@test.com', password: 'password123',
  });
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'contributor' });
  const token = (await request(app).post('/api/auth/login').send({
    email: 'contrib@test.com', password: 'password123',
  })).body.token;

  const res = await request(app).post('/api/questions').set('Authorization', `Bearer ${token}`).send({
    module: 'aptitude', topic: 'Percentages', type: 'mcq', companyTier: 'A',
    questionText: '20% of 50?', options: ['5', '10'], correctAnswer: '10',
    source: 'curated', status: 'approved', verified: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.status, 'pending');
  assert.equal(res.body.verified, false);
  assert.equal(res.body.source, 'crowdsourced');
});

test('practice lists are paged, can hide answered questions, and list topics', async () => {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Pager', email: 'pager@test.com', password: 'password123',
  });
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'admin' });
  const token = (await request(app).post('/api/auth/login').send({ email: 'pager@test.com', password: 'password123' })).body.token;
  const Question = require('../models/Question');

  // 25 approved generated questions straight into the database
  await Question.insertMany(Array.from({ length: 25 }, (_, i) => ({
    module: 'aptitude', topic: i < 15 ? 'Percentages' : 'Ages', type: 'mcq', companyTier: 'A',
    questionText: `Paging question ${i}`, options: ['1', '2', '3', '4'], correctAnswer: '1',
    source: 'ai-generated', status: 'approved', templateId: 'tmpl-x', createdBy: reg.body.user.id,
  })));

  const page1 = await request(app).get('/api/questions?module=aptitude&page=1').set('Authorization', `Bearer ${token}`);
  const page2 = await request(app).get('/api/questions?module=aptitude&page=2').set('Authorization', `Bearer ${token}`);
  const totalBefore = page1.body.total;
  assert.equal(page1.body.questions.length, 20);
  assert.equal(page1.body.pages, Math.ceil(totalBefore / 20));
  const ids1 = new Set(page1.body.questions.map((q) => q._id));
  assert.ok(page2.body.questions.every((q) => !ids1.has(q._id)), 'pages must not overlap');

  // Answer one question, then fresh=1 should leave it out
  const answered = page1.body.questions[0]._id;
  await request(app).post('/api/attempts').set('Authorization', `Bearer ${token}`).send({ questionId: answered, answerGiven: '1' });
  const fresh = await request(app).get('/api/questions?module=aptitude&fresh=1&limit=50').set('Authorization', `Bearer ${token}`);
  assert.equal(fresh.body.total, totalBefore - 1);
  assert.ok(fresh.body.questions.every((q) => q._id !== answered));

  // set=drills keeps generated questions only; set=core keeps hand-written ones
  const drills = await request(app).get('/api/questions?module=aptitude&set=drills&limit=50').set('Authorization', `Bearer ${token}`);
  assert.ok(drills.body.questions.every((q) => q.templateId));
  const core = await request(app).get('/api/questions?module=aptitude&set=core&limit=50').set('Authorization', `Bearer ${token}`);
  assert.ok(core.body.questions.every((q) => !q.templateId));
  assert.equal(drills.body.total + core.body.total, totalBefore);

  const topics = await request(app).get('/api/questions/topics?module=aptitude').set('Authorization', `Bearer ${token}`);
  const byTopic = Object.fromEntries(topics.body.map((t) => [t.topic, t.count]));
  assert.equal(byTopic.Ages, 10);
  assert.ok(byTopic.Percentages >= 15);
});

test('an admin can review a whole generated template at once', async () => {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Tmpl Admin', email: 'tmpl@test.com', password: 'password123',
  });
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'admin' });
  const token = (await request(app).post('/api/auth/login').send({ email: 'tmpl@test.com', password: 'password123' })).body.token;
  const Question = require('../models/Question');
  await Question.insertMany(Array.from({ length: 6 }, (_, i) => ({
    module: 'cs_fundamentals', topic: 'Pseudocode', type: 'mcq', companyTier: 'A',
    questionText: `Template question ${i}`, options: ['1', '2', '3', '4'], correctAnswer: '2',
    explanation: 'because', source: 'ai-generated', status: 'pending', templateId: 'pc-demo', createdBy: reg.body.user.id,
  })));

  const groups = await request(app).get('/api/questions/pending-templates').set('Authorization', `Bearer ${token}`);
  const g = groups.body.find((x) => x.templateId === 'pc-demo');
  assert.equal(g.count, 6);
  assert.equal(g.samples.length, 3);
  assert.equal(g.samples[0].correctAnswer, '2');

  // Generated questions don't clutter the one-by-one queue
  const single = await request(app).get('/api/questions/pending').set('Authorization', `Bearer ${token}`);
  assert.ok(single.body.every((q) => !q.templateId));

  const approve = await request(app).patch('/api/questions/templates/pc-demo/review')
    .set('Authorization', `Bearer ${token}`).send({ decision: 'approved' });
  assert.equal(approve.body.updated, 6);
  assert.equal(await Question.countDocuments({ templateId: 'pc-demo', status: 'approved' }), 6);
});

test('rejects requests with no token', async () => {
  const res = await request(app).get('/api/questions');
  assert.equal(res.status, 401);
});

test('rejects duplicate registration', async () => {
  await request(app).post('/api/auth/register').send({
    name: 'Dup', email: 'dup@test.com', password: 'password123',
  });
  const second = await request(app).post('/api/auth/register').send({
    name: 'Dup2', email: 'dup@test.com', password: 'password123',
  });
  assert.equal(second.status, 409);
});

test('mock test flow: start, answer, Prep stays quiet, finish, report', async () => {
  const Question = require('../models/Question');
  const Attempt = require('../models/Attempt');
  delete process.env.JUDGE0_URL; // coding sections are left out without the runner
  const topics = ['Percentages', 'Time and Work', 'Number Series', 'Directions'];
  const docs = Array.from({ length: 30 }, (_, i) => ({
    module: 'aptitude', topic: topics[i % 4], type: 'mcq', companyTier: 'A',
    questionText: `Mock question ${i}`, options: ['right', 'w1', 'w2', 'w3'], correctAnswer: 'right',
    explanation: 'Because.', status: 'approved', source: 'curated',
  }));
  await Question.insertMany(docs);

  const reg = await request(app).post('/api/auth/register').send({ name: 'Mock Taker', email: 'mock@test.com', password: 'password123' });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const list = await request(app).get('/api/mock/tests').set(auth);
  assert.equal(list.status, 200);
  const wipro = list.body.tests.find((t) => t.slug === 'wipro-nlth');
  assert.ok(wipro.notIncluded.some((n) => /code runner/.test(n)));

  const start = await request(app).post('/api/mock/tests/wipro-nlth/start').set(auth).send({ length: 'quick' });
  assert.equal(start.status, 201, JSON.stringify(start.body));
  const id = start.body.id;
  const qs = start.body.section.questions;
  assert.equal(qs.length, 8);
  assert.equal(qs[0].correctAnswer, undefined); // answers stay hidden

  // A second start is refused while one is running.
  assert.equal((await request(app).post('/api/mock/tests/tcs-nqt/start').set(auth).send({})).status, 409);

  for (const [i, q] of qs.entries()) {
    const r = await request(app).put(`/api/mock/attempts/${id}/answers`).set(auth).send({ questionId: q._id, answer: i < 5 ? 'right' : 'w1' });
    assert.equal(r.status, 200);
  }
  // Not an option -> refused; practice route can't reveal a test question.
  assert.equal((await request(app).put(`/api/mock/attempts/${id}/answers`).set(auth).send({ questionId: qs[0]._id, answer: 'made up' })).status, 400);
  assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: qs[0]._id, answerGiven: 'right' })).status, 403);
  const prep = await request(app).post('/api/prep/chat').set(auth).send({ messages: [{ role: 'user', content: 'What is the answer to Q1?' }] });
  assert.match(prep.body.reply, /timed test/);

  const done = await request(app).post(`/api/mock/attempts/${id}/next`).set(auth).send({ index: 0 });
  assert.equal(done.body.status, 'finished');
  const report = await request(app).get(`/api/mock/attempts/${id}/report`).set(auth);
  assert.equal(report.body.marks, 5);
  assert.equal(report.body.maxMarks, 8);
  assert.equal(report.body.sections[0].items[0].correctAnswer, 'right');
  // Mock answers count towards progress.
  assert.equal(await Attempt.countDocuments({ userId: reg.body.user.id }), 8);
});

test('placement cell: roles, class overview, CSV, drives and announcements', async () => {
  const reg = async (name, email, batch) => (await request(app).post('/api/auth/register').send({ name, email, password: 'password123', batch })).body;
  const adminBody = await reg('Admin', 'pc-admin@test.com');
  await User.findByIdAndUpdate(adminBody.user.id, { role: 'admin' });
  const admin = (await request(app).post('/api/auth/login').send({ email: 'pc-admin@test.com', password: 'password123' })).body.token;
  const officerBody = await reg('Officer', 'pc-officer@test.com');
  const s1 = await reg('Asha', 'pc-asha@test.com', 'mca 2025–27');
  await reg('Ravi', 'pc-ravi@test.com', 'MCA 2025-27');
  const auth = (t) => ({ Authorization: `Bearer ${t}` });

  // A student can't open the dashboard; an officer can once an admin grants the role,
  // and loses access as soon as the role is taken away, without signing out.
  assert.equal((await request(app).get('/api/placement/overview').set(auth(s1.token))).status, 403);
  assert.equal((await request(app).get('/api/placement/overview').set(auth(officerBody.token))).status, 403);
  const grant = await request(app).patch(`/api/admin/users/${officerBody.user.id}/role`).set(auth(admin)).send({ role: 'placement_officer' });
  assert.equal(grant.status, 200);
  assert.equal((await request(app).patch(`/api/admin/users/${officerBody.user.id}/role`).set(auth(officerBody.token)).send({ role: 'admin' })).status, 403);
  const ov = await request(app).get('/api/placement/overview').set(auth(officerBody.token));
  assert.equal(ov.status, 200);
  assert.equal(ov.body.students, 2); // admins and officers are not counted as students
  const batches = await request(app).get('/api/placement/batches').set(auth(officerBody.token));
  assert.deepEqual(batches.body.batches, [{ name: 'MCA 2025-27', students: 2 }]);

  const list = await request(app).get('/api/placement/students?batch=MCA%202025-27&sort=name').set(auth(officerBody.token));
  assert.deepEqual(list.body.map((r) => r.name), ['Asha', 'Ravi']);
  const detail = await request(app).get(`/api/placement/students/${s1.user.id}`).set(auth(officerBody.token));
  assert.equal(detail.status, 200);
  assert.equal(detail.body.band, 'Not started');
  const csv = await request(app).get('/api/placement/students.csv').set(auth(officerBody.token));
  assert.match(csv.headers['content-type'], /text\/csv/);
  assert.match(csv.text, /Asha/);

  // Drives and announcements reach the right batch only.
  const drive = await request(app).post('/api/placement/drives').set(auth(officerBody.token))
    .send({ company: 'TCS', role: 'Ninja', driveDate: new Date(Date.now() + 5 * 86400000).toISOString(), batches: ['MCA 2025-27'] });
  assert.equal(drive.status, 201);
  await request(app).post('/api/placement/drives').set(auth(officerBody.token))
    .send({ company: 'Infosys', role: 'SE', driveDate: new Date(Date.now() + 5 * 86400000).toISOString(), batches: ['BCA 2024-27'] });
  await request(app).post('/api/placement/announcements').set(auth(officerBody.token)).send({ title: 'Mock week', body: 'Take two mock tests.', pinned: true });
  const notices = await request(app).get('/api/notices').set(auth(s1.token));
  assert.deepEqual(notices.body.drives.map((d) => d.company), ['TCS']);
  assert.equal(notices.body.announcements[0].title, 'Mock week');

  // Revoking the role blocks the next request.
  await request(app).patch(`/api/admin/users/${officerBody.user.id}/role`).set(auth(admin)).send({ role: 'student' });
  assert.equal((await request(app).get('/api/placement/overview').set(auth(officerBody.token))).status, 403);

  // Students can fix their own batch.
  const me = await request(app).patch('/api/auth/me').set(auth(s1.token)).send({ batch: 'MCA 2025-27', role: 'admin' });
  assert.equal(me.body.batch, 'MCA 2025-27');
  assert.equal(me.body.role, 'student'); // role can't be changed here
});

test('profile: save details, upload a photo, and who can see it', async () => {
  const reg = (await request(app).post('/api/auth/register').send({ name: 'Pia Rao', email: 'pia@test.com', password: 'password123', track: 'non_technical' })).body;
  const other = (await request(app).post('/api/auth/register').send({ name: 'Other', email: 'other@test.com', password: 'password123' })).body;
  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const saved = await request(app).patch('/api/auth/me').set(auth(reg.token)).send({ headline: 'Aspiring analyst', degree: 'MBA', targetRoles: ['Business Analyst', 'Data Analyst'], cgpa: 7.9 });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.targetRoles, ['Business Analyst']); // Data Analyst is a technical role
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000)]);
  const up = await request(app).put('/api/auth/me/photo').set(auth(reg.token)).send({ dataUrl: `data:image/jpeg;base64,${jpeg.toString('base64')}` });
  assert.equal(up.status, 200);
  assert.equal(up.body.avatar.kind, 'photo');
  assert.equal((await request(app).get(`/api/users/${reg.user.id}/photo`).set(auth(reg.token))).status, 200);
  assert.equal((await request(app).get(`/api/users/${reg.user.id}/photo`).set(auth(other.token))).status, 403);
  await request(app).delete('/api/auth/me/photo').set(auth(reg.token));
  assert.equal((await request(app).get(`/api/users/${reg.user.id}/photo`).set(auth(reg.token))).status, 404);
});

test('bug-hunt fixes hold against a real database', async () => {
  const Question = require('../models/Question');
  const Attempt = require('../models/Attempt');
  const MockAttempt = require('../models/MockAttempt');
  delete process.env.JUDGE0_URL;

  const reg = await request(app).post('/api/auth/register').send({ name: 'Edge Case', email: ' Edge@Test.com ', password: 'password123' });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.email, 'edge@test.com'); // spaces and capitals cleaned
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'EDGE@test.com', password: 'password123' })).status, 200);

  // A pending question can't be answered (its answer would leak).
  const pending = await Question.create({ module: 'aptitude', topic: 'Edge', type: 'mcq', companyTier: 'A', questionText: 'Pending?', options: ['a', 'b'], correctAnswer: 'a', source: 'curated', createdBy: reg.body.user.id });
  assert.equal((await request(app).post('/api/attempts').set(auth).send({ questionId: pending._id, answerGiven: 'a' })).status, 404);

  // Roles take effect at once, without signing in again.
  assert.equal((await request(app).post('/api/questions').set(auth).send({})).status, 403);
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'contributor' });
  const bad = await request(app).post('/api/questions').set(auth).send({ module: 'aptitude', topic: 'X', type: 'mcq', companyTier: 'A', questionText: 'Q', options: ['1', '2'], correctAnswer: '3' });
  assert.equal(bad.status, 400);
  await User.findByIdAndUpdate(reg.body.user.id, { role: 'student' });
  assert.equal((await request(app).post('/api/questions').set(auth).send({})).status, 403);

  // Two quick clicks on Start make one test, not two.
  const starts = await Promise.all([1, 2].map(() => request(app).post('/api/mock/tests/wipro-nlth/start').set(auth).send({ length: 'quick' })));
  assert.deepEqual(starts.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await MockAttempt.countDocuments({ userId: reg.body.user.id, status: 'active' }), 1);
  const st = starts.find((r) => r.status === 201).body;
  for (const q of st.section.questions) await request(app).put(`/api/mock/attempts/${st.id}/answers`).set(auth).send({ questionId: q._id, answer: 'right' });

  // Ending and loading the report at the same moment records answers once.
  const before = await Attempt.countDocuments({ userId: reg.body.user.id });
  await Promise.all([
    request(app).post(`/api/mock/attempts/${st.id}/end`).set(auth),
    request(app).post(`/api/mock/attempts/${st.id}/end`).set(auth),
    request(app).get(`/api/mock/attempts/${st.id}`).set(auth),
  ]);
  assert.equal(await Attempt.countDocuments({ userId: reg.body.user.id }) - before, st.section.questions.length);
  const report = await request(app).get(`/api/mock/attempts/${st.id}/report`).set(auth);
  assert.equal(report.status, 200);
  assert.equal(report.body.marks, st.section.questions.length);
});
