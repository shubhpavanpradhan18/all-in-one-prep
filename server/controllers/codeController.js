const mongoose = require('mongoose');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { LANGUAGES, isLanguage, judgeConfig, execute, judgeOne, summarise, clip } = require('../utils/judge');
const { activeTestQuestionIds } = require('./mockController');

const MAX_CODE_CHARS = 64 * 1024;
const MAX_CUSTOM_INPUT_CHARS = 16 * 1024;

// Shared checks for run and submit. Returns { question, config } or sends
// the error response and returns null.
async function prepare(req, res) {
  const config = judgeConfig();
  if (!config) {
    res.status(503).json({ message: "Code running isn't set up on this server yet. Ask the admin to add a Judge0 server in the settings." });
    return null;
  }
  const { code, language } = req.body || {};
  if (!isLanguage(language)) {
    res.status(400).json({ message: `Choose one of: ${Object.values(LANGUAGES).map((l) => l.name).join(', ')}.` });
    return null;
  }
  if (typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ message: 'Write some code first.' });
    return null;
  }
  if (code.length > MAX_CODE_CHARS) {
    res.status(400).json({ message: 'Your code is longer than 64 KB. Trim it down and try again.' });
    return null;
  }
  const question = mongoose.isValidObjectId(req.params.id)
    ? await Question.findOne({ _id: req.params.id, status: 'approved', type: 'coding' })
    : null;
  if (!question || !question.testCases?.length) {
    res.status(404).json({ message: 'Coding problem not found.' });
    return null;
  }
  return { question, config };
}

// Seconds spent on a question, as sent by the browser: kept only when sensible.
function cleanSeconds(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 24 * 3600 ? Math.round(n) : undefined;
}

function failed(res, err) {
  res.status(502).json({ message: 'The code runner is not responding right now. Try again in a minute.', error: err.message });
}

// POST /api/questions/:id/run
// Runs the examples from the problem text (or the student's own input) and
// shows everything, since nothing here is hidden.
async function runCode(req, res) {
  try {
    const ready = await prepare(req, res);
    if (!ready) return;
    const { question, config } = ready;
    const { code, language, customInput } = req.body;

    if (typeof customInput === 'string' && customInput.trim()) {
      if (customInput.length > MAX_CUSTOM_INPUT_CHARS) return res.status(400).json({ message: 'Custom input is longer than 16 KB.' });
      const [raw] = await execute({ code, language, inputs: [customInput], config });
      const v = judgeOne(raw);
      return res.json({ mode: 'custom', results: [{ input: customInput, got: clip(raw.stdout), verdict: v.verdict, detail: v.detail, timeSec: raw.time }] });
    }

    const samples = question.testCases.slice(0, question.sampleCount || 1);
    const raws = await execute({ code, language, inputs: samples.map((t) => t.input), config });
    res.json({
      mode: 'examples',
      results: raws.map((raw, i) => {
        const v = judgeOne(raw, samples[i].expectedOutput);
        return { input: samples[i].input, expected: samples[i].expectedOutput, got: clip(raw.stdout), verdict: v.verdict, detail: v.detail, timeSec: raw.time };
      }),
    });
  } catch (err) {
    failed(res, err);
  }
}

// POST /api/questions/:id/submit
// Runs every test, records the attempt, and reveals the approach.
async function submitCode(req, res) {
  try {
    const ready = await prepare(req, res);
    if (!ready) return;
    const { question, config } = ready;
    const { code, language, timeTakenSec } = req.body;
    // The practice submit shows the approach, so it is off for problems in
    // a running mock test.
    const inTest = await activeTestQuestionIds(req.user.id);
    if (inTest && inTest.has(String(question._id))) {
      return res.status(403).json({ message: 'This problem is in your mock test. Submit it there.' });
    }

    const raws = await execute({ code, language, inputs: question.testCases.map((t) => t.input), config });
    const summary = summarise(raws, question.testCases, question.sampleCount || 1);

    await Attempt.create({
      userId: req.user.id,
      questionId: question._id,
      module: question.module,
      topic: question.topic,
      answerGiven: `[${language}]\n${code}`,
      isCorrect: summary.verdict === 'Accepted',
      timeTakenSec: cleanSeconds(timeTakenSec),
    });

    res.json({ ...summary, explanation: question.explanation });
  } catch (err) {
    failed(res, err);
  }
}

// GET /api/questions/languages: what the editor can offer, and whether the
// runner is switched on.
function listLanguages(req, res) {
  res.json({
    enabled: !!judgeConfig(),
    languages: Object.entries(LANGUAGES).map(([key, l]) => ({ key, name: l.name })),
  });
}

module.exports = { runCode, submitCode, listLanguages, cleanSeconds };
