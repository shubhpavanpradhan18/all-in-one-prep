// Communication practice: JAM, email writing and AI group discussions.
// Topics come from fixed banks; the AI only judges or voices participants.

const mongoose = require('mongoose');
const CommPractice = require('../models/CommPractice');
const User = require('../models/User');
const { chat, parseJsonReply } = require('../utils/llm');
const C = require('../utils/communication');
const { activeTestQuestionIds, withLock } = require('./mockController');

const aiOn = () => !!(process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL);
const BANKS = { jam: C.JAM_TOPICS, email: C.EMAIL_TASKS, gd: C.GD_TOPICS };
const topicOf = (kind, i) => (kind === 'jam' ? BANKS.jam[i] : BANKS[kind][i].topic || BANKS[kind][i].situation);
const AI_DOWN = "Communication practice needs the AI service, which isn't set up on this server yet.";
const IN_TEST = 'Communication practice is paused while your mock test is running. Finish the test first.';
// The AI participants and markers must not become a way to get help mid-test.
const inTest = async (req, res) => { if (await activeTestQuestionIds(req.user.id)) { res.status(409).json({ message: IN_TEST }); return true; } return false; };

function taskView(kind, i) {
  if (kind === 'jam') return { kind, taskIndex: i, topic: C.JAM_TOPICS[i], seconds: 60 };
  if (kind === 'email') { const t = C.EMAIL_TASKS[i]; return { kind, taskIndex: i, topic: t.situation, to: t.to, situation: t.situation, points: t.points, suggestedMinutes: 10, wordRange: [80, 180] }; }
  const t = C.GD_TOPICS[i];
  return { kind, taskIndex: i, topic: t.topic, type: t.type, participants: C.PARTICIPANTS.map((p) => p.name), turns: C.GD_TURNS };
}

const summary = (p) => ({ id: p._id, kind: p.kind, topic: p.topic, overall: p.overall ?? null, status: p.status, createdAt: p.createdAt });

// GET /api/communication/options
async function options(req, res) {
  try {
    const history = await CommPractice.find({ userId: req.user.id, status: 'finished' }).sort({ createdAt: -1 }).limit(20).select('kind topic overall status createdAt');
    const active = await CommPractice.findOne({ userId: req.user.id, kind: 'gd', status: 'active' }).select('_id topic');
    res.json({ aiOn: aiOn(), history: history.map(summary), activeGd: active ? { id: active._id, topic: active.topic } : null,
      counts: { jam: C.JAM_TOPICS.length, email: C.EMAIL_TASKS.length, gd: C.GD_TOPICS.length } });
  } catch (err) { res.status(500).json({ message: 'Could not load communication practice', error: err.message }); }
}

// GET /api/communication/task?kind=  - a random task the student hasn't done recently.
async function task(req, res) {
  try {
    const { kind } = req.query;
    if (!BANKS[kind]) return res.status(400).json({ message: 'Choose JAM, email or group discussion.' });
    const recent = await CommPractice.find({ userId: req.user.id, kind }).sort({ createdAt: -1 }).limit(Math.floor(BANKS[kind].length * 0.7)).select('taskIndex');
    const seen = new Set(recent.map((r) => r.taskIndex));
    const fresh = BANKS[kind].map((_, i) => i).filter((i) => !seen.has(i));
    const pool = fresh.length ? fresh : BANKS[kind].map((_, i) => i);
    const skip = Number(req.query.not);
    const choices = pool.length > 1 ? pool.filter((i) => i !== skip) : pool;
    res.json(taskView(kind, choices[Math.floor(Math.random() * choices.length)]));
  } catch (err) { res.status(500).json({ message: 'Could not pick a task', error: err.message }); }
}

function readSubmission(req, kind) {
  const i = Number(req.body?.taskIndex);
  if (!Number.isInteger(i) || i < 0 || i >= BANKS[kind].length) return { error: 'That task no longer exists. Pick a new one.' };
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, C.MAX_TEXT) : '';
  if (C.wordCount(text) < 5) return { error: 'Say or write a little more before asking for feedback.' };
  const seconds = Math.max(0, Math.min(3600, Math.round(Number(req.body?.seconds) || 0)));
  return { i, text, seconds };
}

async function judge(messages) {
  const raw = await chat(messages, { json: true, maxTokens: 1100 });
  try { return parseJsonReply(raw); } catch { return {}; }
}

// POST /api/communication/jam  { taskIndex, text, seconds }
async function submitJam(req, res) {
  try {
    if (await inTest(req, res)) return;
    if (!aiOn()) return res.status(503).json({ message: AI_DOWN });
    const s = readSubmission(req, 'jam');
    if (s.error) return res.status(400).json({ message: s.error });
    const topic = C.JAM_TOPICS[s.i];
    const report = C.cleanJam(await judge(C.jamMessages({ topic, text: s.text, seconds: s.seconds || 60 })), { text: s.text, seconds: s.seconds || 60 });
    const p = await CommPractice.create({ userId: req.user.id, kind: 'jam', taskIndex: s.i, topic, text: s.text, seconds: s.seconds, report, overall: report.overall });
    res.status(201).json({ id: p._id, kind: 'jam', topic, text: s.text, report });
  } catch (err) { res.status(err.status || 500).json({ message: 'Could not get feedback. Try again in a moment.', error: err.message }); }
}

// POST /api/communication/email  { taskIndex, text, seconds }
async function submitEmail(req, res) {
  try {
    if (await inTest(req, res)) return;
    if (!aiOn()) return res.status(503).json({ message: AI_DOWN });
    const s = readSubmission(req, 'email');
    if (s.error) return res.status(400).json({ message: s.error });
    const t = C.EMAIL_TASKS[s.i];
    const report = C.cleanEmail(await judge(C.emailMessages({ task: t, text: s.text })), { task: t, text: s.text, seconds: s.seconds });
    const p = await CommPractice.create({ userId: req.user.id, kind: 'email', taskIndex: s.i, topic: t.situation, text: s.text, seconds: s.seconds, report, overall: report.overall });
    res.status(201).json({ id: p._id, kind: 'email', topic: t.situation, text: s.text, report, task: taskView('email', s.i) });
  } catch (err) { res.status(err.status || 500).json({ message: 'Could not get feedback. Try again in a moment.', error: err.message }); }
}

const gdView = (p) => ({ id: p._id, kind: 'gd', topic: p.topic, status: p.status, turns: p.turns, report: p.report || null,
  participants: C.PARTICIPANTS.map((x) => x.name), turnsLeft: Math.max(0, C.GD_TURNS - p.turns.filter((t) => t.speaker === 'student').length) });

async function participantsSpeak(p, studentName) {
  const raw = await chat(C.gdMessages({ topic: p.topic, turns: p.turns, studentName }), { json: true, maxTokens: 500 });
  let parsed = {}; try { parsed = parseJsonReply(raw); } catch { parsed = {}; }
  for (const r of C.readRemarks(parsed)) p.turns.push(r);
}

// POST /api/communication/gd  { taskIndex, studentStarts }
function startGd(req, res) { return withLock(`gd-start:${req.user.id}`, () => startGdNow(req, res)); }
async function startGdNow(req, res) {
  try {
    if (await inTest(req, res)) return;
    if (!aiOn()) return res.status(503).json({ message: AI_DOWN });
    const i = Number(req.body?.taskIndex);
    if (!Number.isInteger(i) || i < 0 || i >= C.GD_TOPICS.length) return res.status(400).json({ message: 'Pick a topic first.' });
    // Only one discussion at a time: an unfinished one is closed without a report.
    await CommPractice.updateMany({ userId: req.user.id, kind: 'gd', status: 'active' }, { status: 'finished' });
    const since = new Date(Date.now() - 86400000);
    if (await CommPractice.countDocuments({ userId: req.user.id, kind: 'gd', createdAt: { $gte: since } }) >= 8) {
      return res.status(429).json({ message: "You've started 8 group discussions in the last day. Review your feedback and come back tomorrow." });
    }
    const topic = C.GD_TOPICS[i].topic;
    const p = new CommPractice({ userId: req.user.id, kind: 'gd', taskIndex: i, topic, status: 'active', turns: [{ speaker: 'Moderator', text: C.gdOpening(topic) }] });
    if (req.body?.studentStarts === false) {
      const user = await User.findById(req.user.id).select('name');
      await participantsSpeak(p, (user?.name || 'Student').split(' ')[0]);
    }
    await p.save();
    res.status(201).json(gdView(p));
  } catch (err) { res.status(err.status || 500).json({ message: 'Could not start the discussion.', error: err.message }); }
}

async function loadOwnGd(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Discussion not found.' }); return null; }
  const p = await CommPractice.findOne({ _id: req.params.id, userId: req.user.id, kind: 'gd' });
  if (!p) { res.status(404).json({ message: 'Discussion not found.' }); return null; }
  return p;
}

// POST /api/communication/gd/:id/say  { text }
// One turn at a time per discussion, so a double click can't add two turns.
function sayGd(req, res) { return withLock(`gd:${req.params.id}`, () => sayGdNow(req, res)); }
async function sayGdNow(req, res) {
  try {
    if (await inTest(req, res)) return;
    const p = await loadOwnGd(req, res); if (!p) return;
    if (p.status !== 'active') return res.status(409).json({ message: 'This discussion has ended.' });
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1500) : '';
    if (C.wordCount(text) < 3) return res.status(400).json({ message: 'Say a little more before sending.' });
    if (p.turns.filter((t) => t.speaker === 'student').length >= C.GD_TURNS) return res.status(409).json({ message: 'You have used all your turns. Ask for feedback.' });
    p.turns.push({ speaker: 'student', text });
    const user = await User.findById(req.user.id).select('name');
    if (p.turns.filter((t) => t.speaker === 'student').length < C.GD_TURNS) await participantsSpeak(p, (user?.name || 'Student').split(' ')[0]);
    await p.save();
    res.json(gdView(p));
  } catch (err) { res.status(err.status || 500).json({ message: 'The other participants could not reply. Try sending again.', error: err.message }); }
}

// POST /api/communication/gd/:id/finish
function finishGd(req, res) { return withLock(`gd:${req.params.id}`, () => finishGdNow(req, res)); }
async function finishGdNow(req, res) {
  try {
    const p = await loadOwnGd(req, res); if (!p) return;
    if (p.report) return res.json(gdView(p));
    if (!p.turns.some((t) => t.speaker === 'student')) {
      p.status = 'finished'; await p.save();
      return res.status(400).json({ message: 'You didn\'t speak in this discussion, so there is nothing to judge.' });
    }
    const user = await User.findById(req.user.id).select('name');
    const studentName = (user?.name || 'Student').split(' ')[0];
    const report = C.cleanGdReport(await judge(C.gdReportMessages({ topic: p.topic, turns: p.turns, studentName })), { turns: p.turns });
    p.report = report; p.overall = report.overall; p.status = 'finished';
    await p.save();
    res.json(gdView(p));
  } catch (err) { res.status(err.status || 500).json({ message: 'Could not prepare feedback. Try again in a moment.', error: err.message }); }
}

// GET /api/communication/:id  - one of the student's own practices.
async function getPractice(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Not found.' });
    const p = await CommPractice.findOne({ _id: req.params.id, userId: req.user.id });
    if (!p) return res.status(404).json({ message: 'Not found.' });
    if (p.kind === 'gd') return res.json(gdView(p));
    res.json({ id: p._id, kind: p.kind, topic: p.topic, text: p.text, report: p.report, task: p.kind === 'email' ? taskView('email', p.taskIndex) : undefined });
  } catch (err) { res.status(500).json({ message: 'Could not load it.', error: err.message }); }
}

module.exports = { options, task, submitJam, submitEmail, startGd, sayGd, finishGd, getPractice };
