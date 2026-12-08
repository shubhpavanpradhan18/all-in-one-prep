const Question = require('../models/Question');

// Fields a contributor is allowed to send. Anything else in the request body
// (status, verified, createdBy, ...) is ignored, so nobody can self-approve
// or mark their own submission as verified.
const SUBMITTABLE_FIELDS = [
  'module', 'topic', 'subtopic', 'type', 'companyTier', 'companyTags',
  'questionText', 'options', 'correctAnswer', 'explanation',
  'codeTemplate', 'testCases', 'source',
];

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

// Students only ever see approved content, and never the answer or
// explanation in the list. Those come back only after they submit an
// attempt (see attemptController), so the answers can't be read from the
// browser's network tab before trying.
async function listQuestions(req, res) {
  try {
    const { module, companyTier, topic, company } = req.query;
    const filter = { status: 'approved' };
    if (module) filter.module = module;
    if (companyTier) filter.companyTier = companyTier;
    if (topic) filter.topic = topic;
    if (company) filter.companyTags = company;

    const questions = await Question.find(filter)
      .select('-correctAnswer -explanation -testCases')
      .sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch questions', error: err.message });
  }
}

// Every submission starts as 'pending', including an admin's own, so all
// content gets a second look before students see it.
async function submitQuestion(req, res) {
  try {
    const data = pick(req.body, SUBMITTABLE_FIELDS);
    if (req.user.role !== 'admin') data.source = 'crowdsourced';
    const question = await Question.create({ ...data, status: 'pending', createdBy: req.user.id });
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ message: 'Failed to submit question', error: err.message });
  }
}

async function listPending(req, res) {
  try {
    const pending = await Question.find({ status: 'pending' })
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 });
    res.json(pending);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch pending questions', error: err.message });
  }
}

// Admin approves or rejects. When approving, the admin can also mark the
// question as verified against a real source (e.g. a senior's interview).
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

    const question = await Question.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }
    res.json(question);
  } catch (err) {
    res.status(500).json({ message: 'Failed to review question', error: err.message });
  }
}

module.exports = { listQuestions, submitQuestion, listPending, reviewQuestion };
