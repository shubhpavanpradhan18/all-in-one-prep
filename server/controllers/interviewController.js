const mongoose = require('mongoose');
const InterviewSession = require('../models/InterviewSession');
const User = require('../models/User');
const { chat, parseJsonReply } = require('../utils/llm');
const { TYPES, LENGTHS, COMPANIES, buildPlan } = require('../utils/interviewBank');
const { activeTestQuestionIds } = require('./mockController');
const I = require('../utils/interview');
const { withLock } = require('./mockController');

const DAILY_LIMIT = 6;
const ACTIVE_WINDOW_MS = 2 * 60 * 60 * 1000; // an untouched interview stops blocking after 2 hours

const aiOn = () => !!(process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL);

// What the browser may see: no hidden answer points and no questions that
// haven't been asked yet.
function view(s) {
  return {
    id: s._id, type: s.type, typeLabel: TYPES[s.type]?.short, company: s.company, length: s.length,
    status: s.status, total: s.items.length, current: s.current, answeredCount: s.answeredCount,
    done: s.current >= s.items.length,
    turns: s.turns.map((t) => ({ role: t.role, text: t.text, kind: t.kind, itemIndex: t.itemIndex })),
    report: s.report || null, startedAt: s.startedAt, finishedAt: s.finishedAt,
  };
}

async function loadOwn(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Interview not found.' }); return null; }
  const s = await InterviewSession.findOne({ _id: req.params.id, userId: req.user.id });
  if (!s) { res.status(404).json({ message: 'Interview not found.' }); return null; }
  return s;
}

// Used by Prep: true while the student is in the middle of an interview.
async function hasActiveInterview(userId) {
  const s = await InterviewSession.findOne({ userId, status: 'active' }).select('updatedAt');
  return !!s && Date.now() - new Date(s.updatedAt).getTime() < ACTIVE_WINDOW_MS;
}

// GET /api/interviews/options
async function getOptions(req, res) {
  try {
    const [active, history] = await Promise.all([
      InterviewSession.findOne({ userId: req.user.id, status: 'active' }).select('type company updatedAt'),
      InterviewSession.find({ userId: req.user.id, status: 'finished', report: { $ne: null } }).sort({ finishedAt: -1 }).limit(20)
        .select('type company length report.overall report.verdict finishedAt'),
    ]);
    res.json({
      aiOn: aiOn(),
      types: Object.entries(TYPES).map(([key, t]) => ({ key, ...t })),
      lengths: Object.entries(LENGTHS).map(([key, n]) => ({ key, questions: n })),
      companies: COMPANIES,
      active: active ? { id: active._id, typeLabel: TYPES[active.type]?.short, company: active.company } : null,
      history: history.map((h) => ({ id: h._id, typeLabel: TYPES[h.type]?.short, company: h.company, length: h.length, overall: h.report?.overall, verdict: h.report?.verdict, finishedAt: h.finishedAt })),
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not load interview options', error: err.message });
  }
}

// POST /api/interviews  { type, length, company, background }
// Two quick clicks on Start must not open two interviews.
function startInterview(req, res) { return withLock(`interview-start:${req.user.id}`, () => startInterviewNow(req, res)); }
async function startInterviewNow(req, res) {
  try {
    if (!aiOn()) return res.status(503).json({ message: "Mock interviews need the AI service, which isn't set up on this server yet." });
    const { type, length = 'standard', company, background } = req.body || {};
    if (!TYPES[type]) return res.status(400).json({ message: 'Choose an interview type.' });
    if (!LENGTHS[length]) return res.status(400).json({ message: 'Choose quick or standard.' });
    if (company && !COMPANIES.includes(company)) return res.status(400).json({ message: 'Choose a company from the list, or none.' });

    if (await activeTestQuestionIds(req.user.id)) return res.status(409).json({ message: 'Finish your mock test before starting an interview.' });
    const active = await InterviewSession.findOne({ userId: req.user.id, status: 'active' });
    if (active) return res.status(409).json({ message: 'You have an interview in progress. Finish or end it first.', interviewId: active._id });
    const since = new Date(); since.setHours(0, 0, 0, 0);
    const today = await InterviewSession.countDocuments({ userId: req.user.id, startedAt: { $gte: since } });
    if (today >= DAILY_LIMIT) return res.status(429).json({ message: `You've done ${DAILY_LIMIT} mock interviews today. Review your reports and come back tomorrow.` });

    const user = await User.findById(req.user.id).select('name');
    const items = buildPlan(type, length, company);
    const s = new InterviewSession({
      userId: req.user.id, type, length, company: company || undefined,
      background: typeof background === 'string' ? background.trim().slice(0, I.MAX_BACKGROUND_CHARS) : undefined,
      items, followUps: items.map(() => false),
      turns: [{ role: 'interviewer', kind: 'question', itemIndex: 0, text: I.opening({ firstName: (user?.name || 'there').split(' ')[0], type, company, items }) }],
    });
    await s.save();
    res.status(201).json(view(s));
  } catch (err) {
    res.status(500).json({ message: 'Could not start the interview', error: err.message });
  }
}

// GET /api/interviews/:id
async function getInterview(req, res) {
  try {
    const s = await loadOwn(req, res);
    if (s) res.json(view(s));
  } catch (err) {
    res.status(500).json({ message: 'Could not load the interview', error: err.message });
  }
}

// POST /api/interviews/:id/answer  { text, durationSec, skip }
function answer(req, res) {
  return withLock(`interview:${req.params.id}`, async () => {
    try {
      const s = await loadOwn(req, res);
      if (!s) return;
      if (s.status !== 'active' || s.current >= s.items.length) return res.status(409).json({ message: 'This interview has ended.' });
      const { skip, durationSec } = req.body || {};
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, I.MAX_ANSWER_CHARS) : '';
      if (!skip && !text) return res.status(400).json({ message: 'Type or say your answer first, or skip the question.' });

      const i = s.current;
      const next = s.items[i + 1];
      const dur = Number.isFinite(durationSec) ? Math.max(0, Math.min(3600, Math.round(durationSec))) : undefined;
      let reply;
      if (skip) {
        reply = { followUp: false, message: I.skipMessage(next) };
      } else {
        const raw = await chat(I.turnMessages(s, text), { json: true, maxTokens: 300 });
        reply = I.readTurn(raw, { followUpAllowed: !s.followUps[i], next });
      }
      s.turns.push({ role: 'candidate', kind: skip ? 'skip' : 'answer', itemIndex: i, text: skip ? '' : text, durationSec: dur });
      if (reply.followUp) {
        s.followUps.set(i, true);
        s.turns.push({ role: 'interviewer', kind: 'follow_up', itemIndex: i, text: reply.message });
      } else {
        s.answeredCount = i + 1;
        s.current = i + 1;
        s.turns.push({ role: 'interviewer', kind: next ? 'question' : 'closing', itemIndex: next ? i + 1 : i, text: reply.message });
      }
      await s.save();
      res.json(view(s));
    } catch (err) {
      res.status(err.status || 500).json({ message: err.status === 502 || err.status === 503 ? 'The interviewer could not reply just now. Your answer was not lost: send it again.' : 'Could not save your answer', error: err.message });
    }
  });
}

// POST /api/interviews/:id/finish  (also ends an interview early)
function finish(req, res) {
  return withLock(`interview:${req.params.id}`, async () => {
    try {
      const s = await loadOwn(req, res);
      if (!s) return;
      if (s.status === 'finished') return res.json(view(s));
      // Ending early during a follow-up still counts the question in progress.
      const started = s.turns.some((t) => t.itemIndex === s.current && t.role === 'candidate');
      s.answeredCount = Math.min(s.items.length, Math.max(s.answeredCount, s.current + (started ? 1 : 0)));
      if (s.answeredCount === 0) {
        s.status = 'finished'; s.finishedAt = new Date(); s.report = null;
        await s.save();
        return res.json(view(s));
      }
      const raw = await chat(I.reportMessages(s), { json: true, maxTokens: 2200 });
      s.report = I.cleanReport(parseJsonReply(raw), s);
      s.status = 'finished';
      s.finishedAt = new Date();
      s.markModified('report');
      await s.save();
      res.json(view(s));
    } catch (err) {
      res.status(err.status || 500).json({ message: 'Your feedback could not be prepared just now. Try again in a moment; your answers are saved.', error: err.message });
    }
  });
}

module.exports = { getOptions, startInterview, getInterview, answer, finish, hasActiveInterview, view, DAILY_LIMIT };
