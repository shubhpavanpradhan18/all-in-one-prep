const Question = require('../models/Question');

// Public-to-logged-in-students listing: only ever shows approved content.
// Filtering by module/companyTier/topic is optional via query params.
async function listQuestions(req, res) {
  try {
    const { module, companyTier, topic } = req.query;
    const filter = { status: 'approved' };
    if (module) filter.module = module;
    if (companyTier) filter.companyTier = companyTier;
    if (topic) filter.topic = topic;

    const questions = await Question.find(filter).sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch questions', error: err.message });
  }
}

// A contributor or admin submits a new question. Contributors always land
// in 'pending' regardless of what they send — only an admin action (below)
// can move a question to 'approved'. Admins submitting directly also land
// in 'pending' by default, so even their own content gets a second look
// before it reaches students; they approve it themselves via the review route.
async function submitQuestion(req, res) {
  try {
    const body = req.body;
    const question = await Question.create({
      ...body,
      status: 'pending',
      createdBy: req.user.id,
    });
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ message: 'Failed to submit question', error: err.message });
  }
}

// Admin-only: list everything sitting in 'pending' for review.
async function listPending(req, res) {
  try {
    const pending = await Question.find({ status: 'pending' }).sort({ createdAt: 1 });
    res.json(pending);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch pending questions', error: err.message });
  }
}

// Admin-only: approve or reject a pending question.
// Expects { decision: 'approved' | 'rejected' } in the body.
async function reviewQuestion(req, res) {
  try {
    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
    }

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { status: decision },
      { new: true }
    );
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }
    res.json(question);
  } catch (err) {
    res.status(500).json({ message: 'Failed to review question', error: err.message });
  }
}

module.exports = { listQuestions, submitQuestion, listPending, reviewQuestion };
