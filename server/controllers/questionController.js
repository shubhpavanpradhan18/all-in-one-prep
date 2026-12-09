const mongoose = require('mongoose');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

// Fields a contributor is allowed to send. Anything else in the request body
// (status, verified, createdBy, ...) is ignored, so nobody can self-approve
// or mark their own submission as verified.
const SUBMITTABLE_FIELDS = [
  'module', 'topic', 'subtopic', 'type', 'companyTier', 'companyTags',
  'questionText', 'options', 'correctAnswer', 'explanation',
  'codeTemplate', 'testCases', 'source',
];

const PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

// Shared filter for the student-facing list and topic counts.
// set=core keeps hand-written questions only; set=drills keeps generated
// ones (for DSA: the pattern drills). Anything else returns both.
// lang filters code reading snippets by language (stored as the subtopic).
// case picks one system design case study's check questions (by title).
function approvedFilter({ module, companyTier, topic, company, set, lang, case: caseTitle }) {
  const filter = { status: 'approved' };
  if (module) filter.module = module;
  if (lang && module === 'code_reading') filter.subtopic = String(lang);
  if (caseTitle && module === 'system_design') filter.subtopic = String(caseTitle);
  if (companyTier) filter.companyTier = companyTier;
  if (topic) filter.topic = topic;
  if (company) filter.companyTags = company;
  if (set === 'core') filter.templateId = { $in: [null, ''] };
  if (set === 'drills') filter.templateId = { $nin: [null, ''] };
  return filter;
}

// GET /api/questions?module=&companyTier=&topic=&company=&set=core|drills&lang=&page=1&limit=20&fresh=1
// Students only ever see approved content, one page at a time, in a fixed
// shuffled order (mixKey) so templates and topics come out interleaved.
// fresh=1 hides questions this student has already answered.
// Answers, explanations and hidden test cases are never included; they come
// back only after an attempt (see attemptController).
async function listQuestions(req, res) {
  try {
    const filter = approvedFilter(req.query);
    if (req.query.fresh === '1') {
      const done = await Attempt.distinct('questionId', { userId: new mongoose.Types.ObjectId(req.user.id) });
      if (done.length) filter._id = { $nin: done };
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || PAGE_SIZE, 1), MAX_PAGE_SIZE);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .select('-correctAnswer -explanation -testCases -mixKey')
        .sort({ mixKey: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Question.countDocuments(filter),
    ]);
    res.json({ questions, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch questions', error: err.message });
  }
}

// GET /api/questions/topics?module=&companyTier=&company=
// Topic names with how many approved questions each has, so the topic
// filter can list every topic even though questions load a page at a time.
async function listTopics(req, res) {
  try {
    const topics = await Question.aggregate([
      { $match: approvedFilter({ ...req.query, topic: undefined }) },
      { $group: { _id: '$topic', count: { $sum: 1 } } },
      { $project: { _id: 0, topic: '$_id', count: 1 } },
      { $sort: { topic: 1 } },
    ]);
    res.json(topics);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch topics', error: err.message });
  }
}

// Checks a contributor's question before it reaches the review queue, so an
// admin never approves an MCQ whose answer isn't one of its options, or a
// coding problem with no tests. Returns an error message or null.
function submissionError(d) {
  const text = (v) => typeof v === 'string' && v.trim().length > 0;
  if (!text(d.questionText)) return 'Write the question.';
  if (String(d.questionText).length > 10000) return 'The question is too long (10,000 characters at most).';
  if (!text(d.topic)) return 'Add a topic.';
  if (d.type === 'mcq') {
    if (!Array.isArray(d.options) || !d.options.every(text)) return 'Every option needs some text.';
    const opts = d.options.map((o) => o.trim());
    if (opts.length < 2 || opts.length > 6) return 'Give between 2 and 6 options.';
    if (new Set(opts).size !== opts.length) return 'Two options are the same.';
    if (!text(d.correctAnswer) || !opts.includes(d.correctAnswer.trim())) return 'The correct answer must be one of the options.';
    d.options = opts;
    d.correctAnswer = d.correctAnswer.trim();
  } else if (d.type === 'coding') {
    if (!Array.isArray(d.testCases) || d.testCases.length < 1) return 'Add at least one test case.';
    if (d.testCases.length > 50) return 'Use at most 50 test cases.';
    if (!d.testCases.every((t) => t && typeof t.input === 'string' && typeof t.expectedOutput === 'string')) return 'Each test case needs an input and an expected output.';
  }
  if (d.companyTags !== undefined && !(Array.isArray(d.companyTags) && d.companyTags.every((t) => typeof t === 'string'))) return 'Company tags should be a list of names.';
  return null;
}

// Every submission starts as 'pending', including an admin's own, so all
// content gets a second look before students see it.
async function submitQuestion(req, res) {
  try {
    const data = pick(req.body, SUBMITTABLE_FIELDS);
    if (req.user.role !== 'admin') data.source = 'crowdsourced';
    const problem = submissionError(data);
    if (problem) return res.status(400).json({ message: problem });
    const question = await Question.create({ ...data, status: 'pending', createdBy: req.user.id });
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ message: 'Failed to submit question', error: err.message });
  }
}

// Admin: individually written questions waiting for review. Generated
// questions are reviewed per template instead (listPendingTemplates).
async function listPending(req, res) {
  try {
    const pending = await Question.find({ status: 'pending', templateId: { $in: [null, ''] } })
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 });
    res.json(pending);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch pending questions', error: err.message });
  }
}

// Admin: generated questions waiting for review, grouped by template, each
// with a few full samples (answers included) to check.
async function listPendingTemplates(req, res) {
  try {
    const groups = await Question.aggregate([
      { $match: { status: 'pending', templateId: { $nin: [null, ''] } } },
      { $sort: { mixKey: 1 } },
      {
        $group: {
          _id: '$templateId',
          module: { $first: '$module' },
          topic: { $first: '$topic' },
          companyTier: { $first: '$companyTier' },
          count: { $sum: 1 },
          samples: { $push: { questionText: '$questionText', options: '$options', correctAnswer: '$correctAnswer', explanation: '$explanation' } },
        },
      },
      { $project: { _id: 0, templateId: '$_id', module: 1, topic: 1, companyTier: 1, count: 1, samples: { $slice: ['$samples', 3] } } },
      { $sort: { module: 1, topic: 1, templateId: 1 } },
    ]);
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch pending templates', error: err.message });
  }
}

// Admin approves or rejects one question. When approving, the admin can also
// mark it verified against a real source (e.g. a senior's interview).
// Body: { decision: 'approved'|'rejected', verified?: boolean, verifiedSource?: string }
async function reviewQuestion(req, res) {
  try {
    const { decision, verified, verifiedSource } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
    }

    const update = { status: decision };
    if (decision === 'approved' && verified) {
      update.verified = true;
      update.verifiedSource = verifiedSource;
      update.lastConfirmedDate = new Date();
    }

    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Question not found' });
    const question = await Question.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }
    res.json(question);
  } catch (err) {
    const bad = err.name === 'ValidationError' || err.name === 'CastError';
    res.status(bad ? 400 : 500).json({ message: bad ? 'Choose a valid verified source.' : 'Failed to review question', error: err.message });
  }
}

// Admin approves or rejects every pending variant of one template at once.
// Body: { decision: 'approved'|'rejected' }
async function reviewTemplate(req, res) {
  try {
    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
    }
    const result = await Question.updateMany(
      { templateId: req.params.templateId, status: 'pending' },
      { status: decision }
    );
    res.json({ templateId: req.params.templateId, decision, updated: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to review template', error: err.message });
  }
}

module.exports = {
  submissionError,
  listQuestions, listTopics, submitQuestion, listPending, listPendingTemplates, reviewQuestion, reviewTemplate,
};
