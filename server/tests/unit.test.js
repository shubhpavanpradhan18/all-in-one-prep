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

// --- mock tests: timing and scoring ---
const mock = require('../utils/mock');
const blueprints = require('../utils/mockBlueprints');
const { plan } = require('../controllers/mockController');

function fakeAttempt(minutes, kinds) {
  return {
    status: 'active', current: 0,
    sections: minutes.map((m, i) => ({ name: `S${i}`, kind: kinds?.[i] || 'mcq', minutes: m, questionIds: ['a', 'b'], answers: [] })),
  };
}
const at = (min) => new Date(Date.UTC(2026, 11, 9, 10, 0) + min * 60000);

test('mock: sections chain, and a student who walks away finds the test over', () => {
  const t = fakeAttempt([10, 20, 5]);
  mock.startSection(t.sections[0], at(0));
  assert.deepEqual(mock.closeExpired(t, at(9)), { changed: false, done: false });
  // 10 minutes and 3 seconds: still inside the grace period
  assert.equal(mock.closeExpired(t, new Date(at(10).getTime() + 3000)).changed, false);
  // Away for 31 minutes: sections 1 and 2 ran out, section 3 started at minute 30
  const r = mock.closeExpired(t, at(31));
  assert.equal(r.changed, true); assert.equal(t.current, 2);
  assert.equal(t.sections[1].startedAt.getTime(), at(10).getTime());
  assert.equal(t.sections[2].deadline.getTime(), at(35).getTime());
  assert.ok(t.sections[0].timedOut && t.sections[1].timedOut);
  assert.equal(mock.closeExpired(t, at(60)).done, true);
});

test('mock: finishing a section early starts the next one now', () => {
  const t = fakeAttempt([10, 20]);
  mock.startSection(t.sections[0], at(0));
  assert.equal(mock.submitSection(t, at(4)).done, false);
  assert.equal(t.sections[1].deadline.getTime(), at(24).getTime());
  assert.equal(mock.submitSection(t, at(10)).done, true);
});

test('mock: scoring gives 1 per MCQ and up to 5 per coding problem by tests passed', () => {
  const t = fakeAttempt([10, 30], ['mcq', 'coding']);
  t.sections[0].answers = [{ questionId: 'a', answer: 'right' }, { questionId: 'b', answer: 'wrong' }];
  t.sections[1].answers = [{ questionId: 'a', passed: 3, total: 4 }];
  const qs = new Map([['a', { topic: 'Percentages', correctAnswer: 'right' }], ['b', { topic: 'Percentages', correctAnswer: 'right' }]]);
  const s = mock.scoreAttempt(t, qs);
  assert.equal(s.sections[0].marks, 1);
  assert.equal(s.sections[1].marks, 3.8); // 5 × 3/4 = 3.75, shown to one decimal
  assert.equal(s.maxMarks, 12);
  assert.equal(s.sections[1].attempted, 1);
});

test('mock blueprints: every section has sizes for both lengths; quick is shorter', () => {
  for (const bp of blueprints) {
    for (const s of bp.sections) {
      assert.ok(s.full.questions > 0 && s.full.minutes > 0, `${bp.slug} ${s.name}`);
      assert.ok(s.quick.questions <= s.full.questions && s.quick.minutes < s.full.minutes, `${bp.slug} ${s.name}`);
    }
  }
  // Without the code runner, coding sections are left out and explained;
  // the code comprehension section needs no runner, so it stays.
  const amazon = plan(blueprints.find((b) => b.slug === 'amazon-sde1'), 'full', false);
  assert.deepEqual(amazon.sections.map((s) => s.module), ['code_reading']);
  assert.ok(amazon.notes.some((n) => /code runner/.test(n)));
});

test('code reading: every mock section topic has questions in every language', () => {
  const { questions } = require('../seed/codeReading');
  const topics = new Set(blueprints.flatMap((bp) => bp.sections.filter((s) => s.module === 'code_reading').flatMap((s) => s.topics)));
  assert.ok(topics.size >= 5);
  for (const t of topics) {
    const langs = new Set(questions.filter((q) => q.topic === t).map((q) => q.subtopic));
    assert.deepEqual([...langs].sort(), ['C++', 'Java', 'JavaScript', 'Python'], t);
  }
});

test('code reading: snippets render the same logic in all four languages', () => {
  const { renderFunction } = require('../seed/codeReading/ir');
  const fn = { name: 'mid_sum', params: [['a', 'int'], ['b', 'int']], ret: 'int', body: [['ret', 'idiv(a + b, 2)']] };
  assert.equal(renderFunction(fn, 'python')[1].text.trim(), 'return (a + b) // 2');
  assert.equal(renderFunction(fn, 'java')[0].text, 'static int midSum(int a, int b) {');
  assert.equal(renderFunction(fn, 'cpp')[1].text.trim(), 'return (a + b) / 2;');
  assert.equal(renderFunction(fn, 'js')[1].text.trim(), 'return Math.floor((a + b) / 2);');
});

test('system design: every mock topic has questions, and case questions match their case', () => {
  const bank = require('../seed/index').filter((q) => q.module === 'system_design');
  const topics = new Set(bank.map((q) => q.topic));
  for (const bp of blueprints) for (const s of bp.sections.filter((x) => x.module === 'system_design')) {
    for (const t of s.topics) assert.ok(topics.has(t), `no questions for ${t}`);
  }
  const { CASES } = require('../seed/designCases');
  for (const c of CASES) {
    assert.ok(c.steps.length >= 4 && (c.flow || c.classes), c.slug);
    assert.equal(bank.filter((q) => q.subtopic === c.title).length, c.questions.length, c.slug);
  }
});

test('system design interviews: one problem, in stages, sized by length', () => {
  const { buildPlan, DESIGN, isTechnical } = require('../utils/interviewBank');
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 20; i++) {
    const quick = buildPlan('system-design', 'quick', undefined, rnd);
    const full = buildPlan('system-design', 'standard', undefined, rnd);
    assert.equal(quick.length, 4);
    assert.equal(full.length, 6);
    const owner = DESIGN.find((d) => d.stages.some((s) => s.key === quick[0].key));
    assert.ok(quick.every((q) => owner.stages.includes(DESIGN.flatMap((d) => d.stages).find((s) => s.key === q.key))), 'stages from one problem');
    assert.equal(quick[0].area, 'Requirements');
  }
  assert.ok(isTechnical('system-design') && !isTechnical('hr'));
});

test('code reading: enough distinct practice per language, at several difficulty levels', () => {
  const { questions } = require('../seed/codeReading');
  const MIN_PER_LANGUAGE = { 'Predict the Output': 100, 'Find the Bug': 25, 'Fix the Bug': 25, 'Time Complexity': 30, 'Code Purpose': 40 };
  for (const [topic, min] of Object.entries(MIN_PER_LANGUAGE)) {
    const qs = questions.filter((q) => q.topic === topic);
    for (const lang of ['Python', 'Java', 'C++', 'JavaScript']) {
      assert.ok(qs.filter((q) => q.subtopic === lang).length >= min, `${topic} in ${lang}`);
    }
    assert.ok(new Set(qs.map((q) => q.companyTier)).size >= 3, `${topic} difficulty levels`);
  }
});

// ---------------------------------------------------------------- placement cell
const P = require('../utils/placement');

test('placement: batch names group however students type them', () => {
  assert.equal(P.normalizeBatch(' mca  2025–27 '), 'MCA 2025-27');
  assert.equal(P.normalizeBatch('MCA 2025 - 27'), 'MCA 2025-27');
  assert.equal(P.normalizeBatch(''), '');
  assert.equal(P.normalizeBatch(undefined), '');
});

test('placement: readiness adds four visible parts and missing parts count as zero', () => {
  const none = P.readiness({});
  assert.equal(none.score, 0);
  assert.equal(none.band, 'Not started');
  const full = P.readiness({ attempts: 100, correct: 100, modulesPractised: 5, mockPcts: [100], interviewScores: [10] });
  assert.equal(full.score, 100);
  assert.equal(full.band, 'On track');
  // Few answers count for less, even at 100% accuracy.
  assert.ok(P.readiness({ attempts: 5, correct: 5 }).parts.practice < P.readiness({ attempts: 20, correct: 20 }).parts.practice);
  // Only the latest three mocks count (newest first).
  assert.equal(P.readiness({ mockPcts: [90, 90, 90, 0] }).parts.mocks, 27);
  const r = P.readiness({ attempts: 40, correct: 30, modulesPractised: 3, mockPcts: [60], interviewScores: [7] });
  assert.equal(r.score, r.parts.practice + r.parts.coverage + r.parts.mocks + r.parts.interviews);
  assert.equal(P.bandFor(75), 'On track'); assert.equal(P.bandFor(74), 'Building'); assert.equal(P.bandFor(25), 'Early'); assert.equal(P.bandFor(24), 'Not started');
});

test('placement: student rows combine practice, mocks and interviews', () => {
  const now = new Date('2026-12-09T12:00:00Z');
  const user = { _id: 'u1', name: 'Asha', email: 'a@x.in', batch: 'mca 2025-27', collegeId: '12' };
  const stats = {
    attempts: new Map([['u1', { byModule: { aptitude: { total: 30, correct: 24 }, dsa: { total: 10, correct: 5 } }, last: new Date('2026-12-01T10:00:00Z') }]]),
    mocks: new Map([['u1', [{ pct: 70, finishedAt: new Date('2026-12-05T10:00:00Z') }]]]),
    interviews: new Map(),
  };
  const row = P.studentRow(user, stats, now);
  assert.equal(row.batch, 'MCA 2025-27');
  assert.equal(row.attempts, 40);
  assert.equal(row.accuracyPct, 72.5);
  assert.equal(row.modulesPractised, 2);
  assert.equal(row.idleDays, 4); // the mock on 5 Dec is the latest activity
  assert.equal(row.inactive, false);
  assert.equal(row.interviewAvg, null);
  const idle = P.studentRow({ _id: 'u2', name: 'B', email: 'b@x.in' }, { attempts: new Map(), mocks: new Map(), interviews: new Map() }, now);
  assert.equal(idle.lastActive, null);
  assert.equal(idle.inactive, true);
});

test('placement: CSV escapes quotes and blocks spreadsheet formulas', () => {
  const row = P.studentRow({ _id: 'u', name: '=HYPERLINK("x")', email: 'e@x.in', batch: 'A, B' }, { attempts: new Map(), mocks: new Map(), interviews: new Map() });
  const csv = P.toCsv([row]);
  const line = csv.split('\n')[1];
  assert.ok(line.startsWith('"\'=HYPERLINK(""x"")"'), line);
  assert.ok(line.includes('"A, B"'));
  assert.equal(csv.split('\n')[0].split(',')[0], 'Name');
});

test('placement: drive and announcement input is validated', () => {
  const { driveInput, announcementInput } = require('../controllers/placementController');
  assert.ok(driveInput({ company: 'TCS' }).error);
  assert.ok(driveInput({ company: 'TCS', role: 'Ninja', driveDate: '2026-12-20', link: 'javascript:alert(1)' }).error);
  const ok = driveInput({ company: ' TCS ', role: 'Ninja', driveDate: '2026-12-20', batches: 'mca 2025-27, MCA 2025–27, ', link: 'https://nextstep.tcs.com' });
  assert.deepEqual(ok.value.batches, ['MCA 2025-27']);
  assert.equal(ok.value.company, 'TCS');
  assert.ok(announcementInput({ title: 'x' }).error);
  assert.equal(announcementInput({ title: 'Mock week', body: 'All batches', batch: 'mca 2025-27' }).value.batch, 'MCA 2025-27');
});

test('placement: access follows the role in the database, not the login token', async () => {
  const User = require('../models/User');
  const requireCurrentRole = require('../middleware/requireCurrentRole');
  const original = User.findById;
  const res = () => { const r = { code: 200 }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
  try {
    // Token says officer, database says student (the role was removed): blocked.
    User.findById = () => ({ select: async () => ({ role: 'student' }) });
    let r = res(); let passed = false;
    await requireCurrentRole('placement_officer', 'admin')({ user: { id: 'x', role: 'placement_officer' } }, r, () => { passed = true; });
    assert.equal(passed, false); assert.equal(r.code, 403);
    // Database says officer: allowed.
    User.findById = () => ({ select: async () => ({ role: 'placement_officer' }) });
    r = res(); passed = false;
    await requireCurrentRole('placement_officer', 'admin')({ user: { id: 'x', role: 'student' } }, r, () => { passed = true; });
    assert.equal(passed, true);
  } finally { User.findById = original; }
});

// ---------------------------------------------------------------- non-technical track
test('communication: word, filler and pace figures come from code', () => {
  const C = require('../utils/communication');
  assert.equal(C.wordCount("I can't go, um, today."), 5);
  assert.deepEqual(C.fillerCount('Um, basically, I like it, um, you know.'), { um: 2, basically: 1, 'you know': 1 });
  const text = Array.from({ length: 120 }, () => 'word').join(' ');
  const r = C.cleanJam({ scores: { relevance: 99, structure: 'x', language: 7, confidence: 8 }, outline: ['a', 'b', 'c', 'd', 'e'] }, { text, seconds: 60 });
  assert.equal(r.scores.relevance, 10); // clamped
  assert.equal(r.scores.structure, 5);  // default when unreadable
  assert.equal(r.wordsPerMinute, 120);
  assert.equal(r.outline.length, 4);
  // Two lines can't score well, whatever the AI says.
  const short = C.cleanJam({ scores: { relevance: 10, structure: 10, language: 10, confidence: 10 } }, { text: 'I think rain is nice.', seconds: 60 });
  assert.ok(short.overall <= 2);
});

test('communication: email feedback checks every point and finds the subject line in code', () => {
  const C = require('../utils/communication');
  const task = C.EMAIL_TASKS[0];
  const text = `Subject: Leave request\n\nDear Sir,\n${'I would like two days of leave next week. '.repeat(6)}\nRegards`;
  const r = C.cleanEmail({ points: [{ covered: true }, { covered: 'true' }, { covered: false }], scores: { tone: 8, structure: 7, grammar: 9 } }, { task, text, seconds: 300 });
  assert.equal(r.points.length, task.points.length); // missing entries count as not covered
  assert.deepEqual(r.points.map((p) => p.covered), [true, true, false, false]);
  assert.equal(r.coverage, 5);
  assert.equal(r.hasSubject, true);
  assert.equal(r.overall, Math.round(((5 * 3 + 8 + 7 + 9) / 6) * 10) / 10);
});

test('communication: GD remarks only come from the listed participants and never stall', () => {
  const C = require('../utils/communication');
  const r = C.readRemarks({ remarks: [{ speaker: 'ritika', text: 'Data says yes.' }, { speaker: 'Ritika', text: 'Again me.' }, { speaker: 'Student', text: 'I agree' }, { speaker: 'Aman', text: 'But consider costs.' }] });
  assert.deepEqual(r.map((x) => x.speaker), ['Ritika', 'Aman']);
  assert.equal(C.readRemarks('garbage').length, 1);
  const rep = C.cleanGdReport({ scores: { content: 9, initiative: 9, listening: 9, communication: 9 } }, { turns: [
    { speaker: 'Moderator', text: 'Begin.' }, { speaker: 'student', text: 'Short point.' }, { speaker: 'Aman', text: 'A long reply from Aman about the topic here.' },
  ] });
  assert.equal(rep.openedDiscussion, true);
  assert.ok(rep.overall <= 2); // two words is not a real contribution
});

test('non-technical track: readiness covers its own modules and counts communication practice', () => {
  const P = require('../utils/placement');
  const now = new Date('2026-12-09T12:00:00Z');
  const stats = {
    attempts: new Map([['n1', { byModule: { aptitude: { total: 20, correct: 15 }, business: { total: 12, correct: 9 } }, last: now }]]),
    mocks: new Map(), interviews: new Map(),
    comms: new Map([['n1', [{ kind: 'gd', overall: 8, finishedAt: now }]]]),
  };
  const nonTech = P.studentRow({ _id: 'n1', name: 'N', email: 'n@x.in', track: 'non_technical' }, stats, now);
  const tech = P.studentRow({ _id: 'n1', name: 'N', email: 'n@x.in' }, stats, now);
  assert.equal(nonTech.modulesPractised, 2);
  assert.equal(nonTech.readinessParts.coverage, 15); // both non-technical modules practised
  assert.equal(tech.modulesPractised, 1);           // business doesn't count for technical
  assert.equal(nonTech.readinessParts.interviews, 16);
  assert.equal(tech.readinessParts.interviews, 0);
  assert.equal(nonTech.commAvg, 8);
});

test('non-technical interview: intro, one question per group in order, closing', () => {
  const { buildPlan, BUSINESS } = require('../utils/interviewBank');
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 10; i++) {
    const full = buildPlan('business-role', 'standard', 'TCS', rnd);
    assert.equal(full.length, 6);
    assert.equal(full[0].key, 'intro'); assert.equal(full[5].key, 'your-questions');
    const groupOf = (k) => BUSINESS.groups.findIndex((g) => g[1].some((q) => q.key === k));
    assert.deepEqual(full.slice(1, 5).map((q) => groupOf(q.key)), [0, 1, 2, 3]);
    const quick = buildPlan('business-role', 'quick', undefined, rnd);
    assert.equal(quick.length, 4);
    const order = quick.slice(1, 3).map((q) => groupOf(q.key));
    assert.ok(order[0] < order[1]);
    assert.ok(!quick.some((q) => q.prompt.includes('{company}')));
  }
});

test('business generators: Excel formulas run through an independent evaluator', () => {
  const { evaluateFormula } = require('../seed/generators/business');
  const grid = ['    A       B        C', '-   -----   ------   -----', '1   Name    Region   Sales', '2   Divya   North      710', '3   Neha    East       380', '4   Karan   North      480'].join('\n');
  assert.equal(evaluateFormula(grid, '=SUMIF(B2:B4, "North", C2:C4)'), '1190');
  assert.equal(evaluateFormula(grid, '=COUNTIF(C2:C4, ">400")'), '2');
  assert.equal(evaluateFormula(grid, '=VLOOKUP("Neha", A2:C4, 3, FALSE)'), '380');
  assert.equal(evaluateFormula(grid, '=VLOOKUP("Zoya", A2:C4, 3, FALSE)'), '#N/A');
  assert.equal(evaluateFormula(grid, '=IF(C3>=400, "Bonus", "No bonus")'), 'No bonus');
  assert.equal(evaluateFormula(grid, '=COUNTIFS(B2:B4, "North", C2:C4, ">=500")'), '1');
});

// ---------------------------------------------------------------- profile
test('profile: fields are cleaned and checked against the track', () => {
  const PR = require('../utils/profile');
  const ok = PR.cleanProfile({
    headline: '  MCA   student  ', degree: 'MCA', gradYear: '2027', cgpa: '8.456',
    targetRoles: ['Data Analyst', 'Data Analyst', 'Business Analyst', 'Made-up role'],
    skills: ['SQL', 'sql', ' Power BI ', ''], links: { linkedin: 'linkedin.com/in/asha', github: '', portfolio: '' },
    avatar: { kind: 'character', character: { skin: 2, hair: 99, eyes: 'x' } },
  }, 'technical');
  assert.equal(ok.value.headline, 'MCA student');
  assert.equal(ok.value.gradYear, 2027);
  assert.equal(ok.value.cgpa, 8.46);
  assert.deepEqual(ok.value.targetRoles, ['Data Analyst']); // Business Analyst belongs to the other track
  assert.deepEqual(ok.value.skills, ['SQL', 'Power BI']);
  assert.equal(ok.value.links.linkedin, 'https://linkedin.com/in/asha');
  assert.equal(ok.value.avatar.character.skin, 2);
  assert.equal(ok.value.avatar.character.hair, 0); // out of range falls back
  assert.ok(PR.cleanProfile({ cgpa: 11 }, 'technical').error);
  assert.ok(PR.cleanProfile({ degree: 'PhD in Magic' }, 'technical').error);
  assert.ok(PR.cleanProfile({ links: { linkedin: 'https://evil.example/in/x' } }, 'technical').error);
  assert.ok(PR.cleanProfile({ links: { portfolio: 'javascript:alert(1)' } }, 'technical').error);
  assert.ok(PR.cleanProfile({ targetRoles: PR.TARGET_ROLES.technical.slice(0, 6) }, 'technical').error);
  assert.deepEqual(PR.cleanProfile({}, 'technical').value, {}); // only sent fields change
});

test('profile: photos must be real, small images', () => {
  const PR = require('../utils/profile');
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
  assert.ok(PR.decodePhoto(`data:image/jpeg;base64,${jpeg.toString('base64')}`).value);
  assert.ok(PR.decodePhoto(`data:image/png;base64,${jpeg.toString('base64')}`).error); // says PNG, is JPEG
  assert.ok(PR.decodePhoto('data:image/svg+xml;base64,PHN2Zz4=').error);           // SVG can carry scripts
  const big = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(PR.MAX_PHOTO)]);
  assert.ok(PR.decodePhoto(`data:image/jpeg;base64,${big.toString('base64')}`).error);
});

test('profile: strength counts what is filled in', () => {
  const PR = require('../utils/profile');
  assert.equal(PR.completeness({}).pct, 0);
  const full = { avatar: { kind: 'character' }, headline: 'x', degree: 'MCA', college: 'C', gradYear: 2027, batch: 'B', targetRoles: ['Data Analyst'], skills: ['a', 'b', 'c'], links: { github: 'https://github.com/x' } };
  assert.deepEqual(PR.completeness(full), { pct: 100, missing: [] });
  // A photo choice without an uploaded photo doesn't count.
  assert.ok(PR.completeness({ ...full, avatar: { kind: 'photo' } }).missing.some((m) => m.key === 'picture'));
});
