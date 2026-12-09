// System design case studies. The walkthroughs are fixed content from
// seed/designCases.js; their check questions live in the question bank,
// so this controller adds the student's own progress on each case.

const mongoose = require('mongoose');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { CASES } = require('../seed/designCases');

const summary = (c) => ({
  slug: c.slug, kind: c.kind, title: c.title, level: c.level, summary: c.summary,
  steps: c.steps.length, questions: c.questions.length,
});

// Right and answered counts per case title, from this student's attempts.
async function progressByCase(userId) {
  const qs = await Question.find({ module: 'system_design', topic: 'Case Studies', status: 'approved' }).select('subtopic');
  const titleOf = new Map(qs.map((q) => [String(q._id), q.subtopic]));
  const attempts = await Attempt.find({ userId: new mongoose.Types.ObjectId(userId), questionId: { $in: qs.map((q) => q._id) } })
    .sort({ attemptedAt: 1 }).select('questionId isCorrect');
  // Latest attempt per question counts.
  const latest = new Map();
  for (const a of attempts) latest.set(String(a.questionId), a.isCorrect);
  const out = {};
  for (const [id, ok] of latest) {
    const t = titleOf.get(id);
    out[t] = out[t] || { answered: 0, correct: 0 };
    out[t].answered++;
    if (ok) out[t].correct++;
  }
  return out;
}

// GET /api/design/cases
async function listCases(req, res) {
  try {
    const progress = await progressByCase(req.user.id);
    res.json(CASES.map((c) => ({ ...summary(c), progress: progress[c.title] || { answered: 0, correct: 0 } })));
  } catch (err) {
    res.status(500).json({ message: 'Could not load the case studies', error: err.message });
  }
}

// GET /api/design/cases/:slug  (the walkthrough; check questions come from /api/questions?case=)
function getCase(req, res) {
  const c = CASES.find((x) => x.slug === req.params.slug);
  if (!c) return res.status(404).json({ message: 'No case study with that name.' });
  const { questions, ...rest } = c; // answers never go out with the walkthrough
  res.json({ ...rest, questionCount: questions.length });
}

module.exports = { listCases, getCase };
