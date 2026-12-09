const mongoose = require('mongoose');
const MockAttempt = require('../models/MockAttempt');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const blueprints = require('../utils/mockBlueprints');
const { judgeConfig, execute, summarise, isLanguage } = require('../utils/judge');
const { GRACE_MS, startSection, isOpen, closeExpired, submitSection, endTest, answerFor, scoreAttempt } = require('../utils/mock');

const MAX_CODE_CHARS = 64 * 1024;

// Saves to one attempt run one at a time, so two quick answer clicks can't
// overwrite each other. One server process is enough for a college.
const locks = new Map();
function withLock(rawId, fn) {
  const id = String(rawId).toLowerCase();
  const prev = locks.get(id) || Promise.resolve();
  const run = prev.then(fn, fn);
  const tail = run.catch(() => {});
  locks.set(id, tail);
  tail.then(() => { if (locks.get(id) === tail) locks.delete(id); });
  return run;
}

const pctOf = (r) => (r.maxMarks ? Math.round((r.marks / r.maxMarks) * 100) : 0);
const blueprintFor = (slug) => blueprints.find((b) => b.slug === slug);
const oid = (id) => new mongoose.Types.ObjectId(id);

// The parts of a blueprint this server can run right now.
function plan(bp, length, judgeOn) {
  const sections = [], notes = [...bp.notIncluded];
  for (const s of bp.sections) {
    if (s.kind === 'coding' && !judgeOn) { notes.push(`${s.name}: needs the code runner, which isn't switched on yet.`); continue; }
    sections.push({ ...s, ...s[length] });
  }
  return { sections, notes };
}

// Random questions for one section. Prefers questions the student hasn't
// tried and the section's difficulty tiers, then relaxes those filters if
// the bank is too small.
async function pickQuestions(section, userId, tried) {
  const base = { status: 'approved', module: section.module, type: section.kind === 'coding' ? 'coding' : 'mcq' };
  if (section.topics?.length) base.topic = { $in: section.topics };
  const tiers = section.tiers ? { companyTier: { $in: section.tiers } } : {};
  const attemptsInOrder = [{ ...base, ...tiers, _id: { $nin: tried } }, { ...base, ...tiers }, { ...base, _id: { $nin: tried } }, base];
  const picked = [];
  const seen = new Set();
  for (const match of attemptsInOrder) {
    if (picked.length >= section.questions) break;
    const need = section.questions - picked.length;
    const rows = await Question.aggregate([{ $match: { ...match, _id: { ...(match._id || {}), $nin: [...(match._id?.$nin || []), ...picked] } } }, { $sample: { size: need } }, { $project: { _id: 1 } }]);
    for (const r of rows) if (!seen.has(String(r._id))) { seen.add(String(r._id)); picked.push(r._id); }
  }
  // Questions on the same reading passage sit together, after the others,
  // as in the real tests.
  if (section.topics?.includes('Reading Comprehension') && picked.length > 1) {
    const info = await Question.find({ _id: { $in: picked } }).select('topic subtopic');
    const key = new Map(info.map((d) => [String(d._id), d.topic === 'Reading Comprehension' ? `1|${d.subtopic}` : '0|']));
    picked.sort((a, b) => key.get(String(a)).localeCompare(key.get(String(b))));
  }
  return picked;
}

// Grades the attempt, stores the score, and records each answered question
// as a normal attempt so it counts towards progress and weak topics.
async function finish(attempt) {
  const ids = attempt.sections.flatMap((s) => s.questionIds);
  const questions = await Question.find({ _id: { $in: ids } }).select('module topic type correctAnswer');
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  const score = scoreAttempt(attempt, byId);
  attempt.finishedAt = attempt.finishedAt || new Date();
  // Only one request may finish a test. The update matches only while the
  // stored test is still active, so a second request arriving at the same
  // moment changes nothing and doesn't record the answers twice.
  const result = await MockAttempt.updateOne(
    { _id: attempt._id, status: 'active' },
    { $set: { status: 'finished', finishedAt: attempt.finishedAt, marks: score.marks, maxMarks: score.maxMarks, current: attempt.current, sections: attempt.sections } }
  );
  attempt.status = 'finished';
  attempt.marks = score.marks;
  attempt.maxMarks = score.maxMarks;
  if (!result.modifiedCount) return;
  const records = [];
  for (const s of attempt.sections) {
    for (const a of s.answers) {
      const q = byId.get(String(a.questionId));
      if (!q || (s.kind === 'mcq' && !a.answer) || (s.kind === 'coding' && !a.total)) continue;
      records.push({
        userId: attempt.userId, questionId: q._id, module: q.module, topic: q.topic,
        answerGiven: s.kind === 'mcq' ? a.answer : `[${a.language}]\n${a.code}`,
        isCorrect: s.kind === 'mcq' ? a.answer === q.correctAnswer : a.passed === a.total,
        attemptedAt: a.answeredAt || attempt.finishedAt,
      });
    }
  }
  if (records.length) await Attempt.insertMany(records);
}

// Loads the student's attempt, closing any sections whose time is up.
async function loadOwn(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Test not found.' }); return null; }
  const attempt = await MockAttempt.findOne({ _id: req.params.id, userId: req.user.id });
  if (!attempt) { res.status(404).json({ message: 'Test not found.' }); return null; }
  if (attempt.status === 'active') {
    const { changed, done } = closeExpired(attempt, new Date());
    if (done) await finish(attempt);
    else if (changed) await attempt.save();
  }
  return attempt;
}

// The student's unfinished test, if any (closing it if its time ran out).
async function findActive(userId) {
  const found = await MockAttempt.findOne({ userId, status: 'active' }).select('_id');
  if (!found) return null;
  return withLock(found._id, async () => {
    const attempt = await MockAttempt.findOne({ _id: found._id, status: 'active' });
    if (!attempt) return null;
    const { changed, done } = closeExpired(attempt, new Date());
    if (done) { await finish(attempt); return null; }
    if (changed) await attempt.save();
    return attempt;
  });
}

// What the test screen needs: the current section's questions without
// answers or tests, the saved answers, and the server clock.
async function stateOf(attempt) {
  const base = {
    id: attempt._id, slug: attempt.slug, company: attempt.company, testName: attempt.testName,
    length: attempt.length, status: attempt.status, current: attempt.current, serverNow: new Date(),
    notIncluded: attempt.notIncluded,
    sections: attempt.sections.map((s, i) => ({
      name: s.name, kind: s.kind, minutes: s.minutes, questions: s.questionIds.length,
      state: i < attempt.current ? 'done' : i === attempt.current ? 'current' : 'upcoming',
    })),
  };
  if (attempt.status !== 'active') return base;
  const s = attempt.sections[attempt.current];
  const qs = await Question.find({ _id: { $in: s.questionIds } }).select('module topic type companyTier questionText options sampleCount');
  const byId = new Map(qs.map((q) => [String(q._id), q]));
  return {
    ...base,
    section: {
      index: attempt.current, name: s.name, kind: s.kind, minutes: s.minutes, startedAt: s.startedAt, deadline: s.deadline,
      questions: s.questionIds.map((id) => byId.get(String(id))).filter(Boolean),
      answers: s.answers.map((a) => ({ questionId: a.questionId, answer: a.answer, flagged: a.flagged, passed: a.passed, total: a.total, verdict: a.verdict, language: a.language, code: a.code })),
    },
  };
}

// GET /api/mock/tests
async function listTests(req, res) {
  try {
    const judgeOn = !!judgeConfig();
    const history = await MockAttempt.find({ userId: req.user.id, status: 'finished' }).sort({ finishedAt: -1 }).select('slug marks maxMarks finishedAt length');
    const active = await findActive(req.user.id);
    res.json({
      judgeOn,
      active: active ? { id: active._id, testName: active.testName } : null,
      tests: blueprints.map((bp) => {
        const lengths = Object.fromEntries(['full', 'quick'].map((len) => {
          const { sections } = plan(bp, len, judgeOn);
          return [len, { minutes: sections.reduce((t, s) => t + s.minutes, 0), questions: sections.reduce((t, s) => t + s.questions, 0), sections: sections.map((s) => ({ name: s.name, kind: s.kind, questions: s.questions, minutes: s.minutes })) }];
        }));
        const mine = history.filter((h) => h.slug === bp.slug);
        return {
          slug: bp.slug, company: bp.company, testName: bp.testName, tier: bp.tier, about: bp.about, sizeNote: bp.sizeNote,
          notIncluded: plan(bp, 'full', judgeOn).notes, lengths,
          runnable: lengths.full.sections.length > 0,
          attempts: mine.length,
          lastPct: mine[0] ? pctOf(mine[0]) : null,
          bestPct: mine.length ? Math.max(...mine.map(pctOf)) : null,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not load mock tests', error: err.message });
  }
}

// POST /api/mock/tests/:slug/start  { length: 'full' | 'quick' }
function startTest(req, res) {
  // Two quick clicks on Start must not create two running tests.
  return withLock(`start:${req.user.id}`, () => startTestNow(req, res));
}
async function startTestNow(req, res) {
  try {
    const bp = blueprintFor(req.params.slug);
    if (!bp) return res.status(404).json({ message: 'Mock test not found.' });
    const length = req.body?.length === 'quick' ? 'quick' : 'full';
    const active = await findActive(req.user.id);
    if (active) return res.status(409).json({ message: `You already have ${active.testName} in progress. Finish or end it first.`, attemptId: active._id });

    const { sections, notes } = plan(bp, length, !!judgeConfig());
    const tried = (await Attempt.distinct('questionId', { userId: oid(req.user.id) })).map(oid);
    const built = [];
    for (const s of sections) {
      const ids = await pickQuestions(s, req.user.id, tried);
      if (!ids.length) { notes.push(`${s.name}: no approved questions for this section yet.`); continue; }
      built.push({ name: s.name, kind: s.kind, minutes: s.minutes, questionIds: ids, answers: [] });
    }
    if (!built.length) return res.status(503).json({ message: 'This mock test needs questions that are not in the bank yet.' });

    const attempt = new MockAttempt({ userId: req.user.id, slug: bp.slug, company: bp.company, testName: bp.testName, length, sections: built, notIncluded: notes });
    startSection(attempt.sections[0], new Date());
    await attempt.save();
    res.status(201).json(await stateOf(attempt));
  } catch (err) {
    res.status(500).json({ message: 'Could not start the test', error: err.message });
  }
}

// GET /api/mock/attempts/:id
function getAttempt(req, res) {
  return withLock(req.params.id, () => getAttemptNow(req, res));
}
async function getAttemptNow(req, res) {
  try {
    const attempt = await loadOwn(req, res);
    if (attempt) res.json(await stateOf(attempt));
  } catch (err) {
    res.status(500).json({ message: 'Could not load the test', error: err.message });
  }
}

// Checks that a question can be answered right now. Sends the error and
// returns null otherwise.
function openQuestion(attempt, questionId, kind, res) {
  if (attempt.status !== 'active') { res.status(409).json({ message: 'This test has finished.', finished: true }); return null; }
  const s = attempt.sections[attempt.current];
  if (!isOpen(s, new Date())) { res.status(409).json({ message: "Time's up for this section." }); return null; }
  if (s.kind !== kind || !s.questionIds.some((id) => String(id) === String(questionId))) { res.status(400).json({ message: 'That question is not in the current section.' }); return null; }
  return s;
}

// PUT /api/mock/attempts/:id/answers  { questionId, answer, flagged }
function saveAnswer(req, res) {
  return withLock(req.params.id, async () => {
    try {
      const attempt = await loadOwn(req, res);
      if (!attempt) return;
      const { questionId, answer, flagged } = req.body || {};
      const s = openQuestion(attempt, questionId, 'mcq', res);
      if (!s) return;
      if (answer != null) {
        const q = await Question.findById(questionId).select('options');
        if (!q || !q.options.includes(answer)) return res.status(400).json({ message: 'That is not one of the options.' });
      }
      let a = answerFor(s, questionId);
      if (!a) { s.answers.push({ questionId }); a = s.answers[s.answers.length - 1]; }
      if (answer !== undefined) { a.answer = answer || undefined; a.answeredAt = new Date(); }
      if (flagged !== undefined) a.flagged = !!flagged;
      attempt.markModified('sections');
      await attempt.save();
      res.json({ ok: true, serverNow: new Date() });
    } catch (err) {
      res.status(500).json({ message: 'Could not save your answer', error: err.message });
    }
  });
}

// POST /api/mock/attempts/:id/code  { questionId, language, code }
// Runs every test. The best result counts; nothing about hidden tests or the
// approach is shown until the report.
async function submitMockCode(req, res) {
  try {
    const config = judgeConfig();
    if (!config) return res.status(503).json({ message: "Code running isn't set up on this server yet." });
    const { questionId, language, code } = req.body || {};
    if (!isLanguage(language)) return res.status(400).json({ message: 'Choose a language.' });
    if (typeof code !== 'string' || !code.trim() || code.length > MAX_CODE_CHARS) return res.status(400).json({ message: 'Write some code first (up to 64 KB).' });
    const attempt = await withLock(req.params.id, () => loadOwn(req, res));
    if (!attempt) return;
    if (!openQuestion(attempt, questionId, 'coding', res)) return;

    const q = await Question.findById(questionId).select('testCases sampleCount');
    if (!q || !q.testCases?.length) return res.status(404).json({ message: 'This problem is no longer available.' });
    const raws = await execute({ code, language, inputs: q.testCases.map((t) => t.input), config });
    const summary = summarise(raws, q.testCases, q.sampleCount || 1);

    await withLock(req.params.id, async () => {
      const fresh = await MockAttempt.findById(attempt._id);
      if (!fresh || fresh.status !== 'active') return; // the test ended while the code ran
      const s = fresh.sections[fresh.current];
      if (!s || !s.questionIds.some((id) => String(id) === String(questionId))) return; // section closed meanwhile
      let a = answerFor(s, questionId);
      if (!a) { s.answers.push({ questionId }); a = s.answers[s.answers.length - 1]; }
      if (a.total == null || summary.passed >= a.passed) {
        Object.assign(a, { language, code, passed: summary.passed, total: summary.total, verdict: summary.verdict, answeredAt: new Date() });
      }
      fresh.markModified('sections');
      await fresh.save();
    });
    const { explanation, ...visible } = summary; // eslint-disable-line no-unused-vars
    res.json(visible);
  } catch (err) {
    res.status(502).json({ message: 'The code runner is not responding right now. Try again in a minute.', error: err.message });
  }
}

// POST /api/mock/attempts/:id/next  { index }  (submit the current section)
function nextSection(req, res) {
  return withLock(req.params.id, async () => {
    try {
      const attempt = await loadOwn(req, res);
      if (!attempt) return;
      if (attempt.status === 'active' && Number(req.body?.index) === attempt.current) {
        const { done } = submitSection(attempt, new Date());
        if (done) await finish(attempt); else await attempt.save();
      }
      res.json(await stateOf(attempt));
    } catch (err) {
      res.status(500).json({ message: 'Could not submit the section', error: err.message });
    }
  });
}

// POST /api/mock/attempts/:id/end  (finish the whole test now)
function endAttempt(req, res) {
  return withLock(req.params.id, async () => {
    try {
      const attempt = await loadOwn(req, res);
      if (!attempt) return;
      if (attempt.status === 'active') { endTest(attempt, new Date()); await finish(attempt); }
      res.json(await stateOf(attempt));
    } catch (err) {
      res.status(500).json({ message: 'Could not end the test', error: err.message });
    }
  });
}

// GET /api/mock/attempts/:id/report
function getReport(req, res) {
  return withLock(req.params.id, () => getReportNow(req, res));
}
async function getReportNow(req, res) {
  try {
    const attempt = await loadOwn(req, res);
    if (!attempt) return;
    if (attempt.status !== 'finished') return res.status(409).json({ message: 'The report is ready when the test ends.' });
    const ids = attempt.sections.flatMap((s) => s.questionIds);
    const qs = await Question.find({ _id: { $in: ids } }).select('module topic type questionText options correctAnswer explanation');
    const score = scoreAttempt(attempt, new Map(qs.map((q) => [String(q._id), q])));
    const previous = await MockAttempt.find({ userId: req.user.id, slug: attempt.slug, status: 'finished', _id: { $ne: attempt._id }, finishedAt: { $lt: attempt.finishedAt } })
      .sort({ finishedAt: -1 }).limit(5).select('marks maxMarks finishedAt length');
    res.json({
      id: attempt._id, slug: attempt.slug, company: attempt.company, testName: attempt.testName, length: attempt.length,
      startedAt: attempt.startedAt, finishedAt: attempt.finishedAt, notIncluded: attempt.notIncluded, ...score,
      previous: previous.map((p) => ({ pct: pctOf(p), finishedAt: p.finishedAt, length: p.length })),
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not load the report', error: err.message });
  }
}

// GET /api/mock/attempts  (finished tests, newest first)
async function listAttempts(req, res) {
  try {
    const rows = await MockAttempt.find({ userId: req.user.id, status: 'finished' }).sort({ finishedAt: -1 }).limit(30)
      .select('testName company slug length marks maxMarks finishedAt');
    res.json(rows.map((r) => ({ id: r._id, testName: r.testName, company: r.company, slug: r.slug, length: r.length, pct: r.maxMarks ? Math.round((r.marks / r.maxMarks) * 100) : 0, marks: r.marks, maxMarks: r.maxMarks, finishedAt: r.finishedAt })));
  } catch (err) {
    res.status(500).json({ message: 'Could not load your tests', error: err.message });
  }
}

// For other controllers: question ids in the student's running test, so
// practice routes can't be used to peek at answers mid-test.
async function activeTestQuestionIds(userId) {
  const attempt = await MockAttempt.findOne({ userId, status: 'active' }).select('sections current status');
  if (!attempt) return null;
  const s = attempt.sections[attempt.current];
  if (!s || !s.deadline) return null;
  // Sections run back to back, so the test is over once the current
  // deadline plus every later section's time has passed.
  const laterMs = attempt.sections.slice(attempt.current + 1).reduce((t, x) => t + x.minutes * 60000, 0);
  if (Date.now() > new Date(s.deadline).getTime() + GRACE_MS + laterMs) return null;
  return new Set(attempt.sections.flatMap((x) => x.questionIds.map(String)));
}

module.exports = {
  listTests, startTest, getAttempt, saveAnswer, submitMockCode, nextSection, endAttempt, getReport, listAttempts,
  activeTestQuestionIds, plan, withLock, finish,
};
