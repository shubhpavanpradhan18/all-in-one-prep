const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const { isAnswerCorrect } = require('../utils/grading');
const { getProgress, getWeakTopics, getTopicStats } = require('../utils/progress');
const { getActivity } = require('../utils/activity');
const { activeTestQuestionIds } = require('./mockController');
const { cleanSeconds } = require('./codeController');

// Records one attempt. We look up the question server-side to grade it and
// to fill in `module`, `topic` and `isCorrect` ourselves. Never trust the
// client to tell us whether its own answer was correct.
async function recordAttempt(req, res) {
  try {
    const { questionId, answerGiven, timeTakenSec } = req.body;
    // Only approved questions can be answered: a pending or rejected one
    // would otherwise reveal its answer to anyone who knew its id.
    const question = mongoose.isValidObjectId(questionId)
      ? await Question.findOne({ _id: questionId, status: 'approved' })
      : null;
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }
    const inTest = await activeTestQuestionIds(req.user.id);
    if (inTest && inTest.has(String(question._id))) {
      return res.status(403).json({ message: 'This question is in your mock test. Answer it there.' });
    }
    if (question.type === 'coding') {
      // Coding answers are only recorded by the code runner, after the code
      // has actually been run against the tests.
      return res.status(400).json({ message: 'Submit coding solutions with the Submit button so they can be tested.' });
    }

    if (typeof answerGiven !== 'string' || !answerGiven) {
      return res.status(400).json({ message: 'Choose an answer first.' });
    }

    const attempt = await Attempt.create({
      userId: req.user.id,
      questionId,
      module: question.module,
      topic: question.topic,
      answerGiven,
      isCorrect: isAnswerCorrect(question, answerGiven),
      timeTakenSec: cleanSeconds(timeTakenSec),
    });

    // The answer and explanation are revealed only now, after the student
    // has committed to an answer. The question list never includes them.
    res.status(201).json({
      ...attempt.toObject(),
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
    });
  } catch (err) {
    res.status(400).json({ message: 'Failed to record attempt', error: err.message });
  }
}

async function getMyProgress(req, res) {
  try {
    res.json(await getProgress(req.user.id));
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute progress', error: err.message });
  }
}

async function getMyWeakTopics(req, res) {
  try {
    res.json(await getWeakTopics(req.user.id));
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute weak topics', error: err.message });
  }
}

async function getMyActivity(req, res) {
  try {
    res.json(await getActivity(req.user.id));
  } catch (err) {
    res.status(500).json({ message: 'Failed to load your activity', error: err.message });
  }
}

async function getMyTopics(req, res) {
  try {
    res.json(await getTopicStats(req.user.id));
  } catch (err) {
    res.status(500).json({ message: 'Failed to load your topics', error: err.message });
  }
}

module.exports = { recordAttempt, getMyProgress, getMyWeakTopics, getMyActivity, getMyTopics };
