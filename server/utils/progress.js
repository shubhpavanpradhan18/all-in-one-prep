const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');

// Shared by the progress page, the weak-topics endpoint, and the Prep bot
// (which reads these so it can give advice based on the student's real data).

async function getProgress(userId) {
  return Attempt.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$module',
        totalAttempts: { $sum: 1 },
        correctAttempts: { $sum: { $cond: ['$isCorrect', 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        module: '$_id',
        totalAttempts: 1,
        correctAttempts: 1,
        accuracyPct: {
          $round: [{ $multiply: [{ $divide: ['$correctAttempts', '$totalAttempts'] }, 100] }, 1],
        },
      },
    },
  ]);
}

// Topics where the student has tried at least `minAttempts` questions and is
// below `threshold`% accuracy, weakest first. The minimum avoids flagging a
// topic as "weak" after one unlucky question.
async function getWeakTopics(userId, { minAttempts = 3, threshold = 60, limit = 5 } = {}) {
  return Attempt.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), topic: { $ne: null } } },
    {
      $group: {
        _id: { module: '$module', topic: '$topic' },
        total: { $sum: 1 },
        correct: { $sum: { $cond: ['$isCorrect', 1, 0] } },
      },
    },
    { $match: { total: { $gte: minAttempts } } },
    {
      $project: {
        _id: 0,
        module: '$_id.module',
        topic: '$_id.topic',
        total: 1,
        accuracyPct: { $round: [{ $multiply: [{ $divide: ['$correct', '$total'] }, 100] }, 1] },
      },
    },
    { $match: { accuracyPct: { $lt: threshold } } },
    { $sort: { accuracyPct: 1 } },
    { $limit: limit },
  ]);
}

// Every topic the student has tried, with accuracy, for the dashboard's
// topic map. Sorted by module, then by how much practice the topic has had.
async function getTopicStats(userId) {
  return Attempt.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), topic: { $ne: null } } },
    {
      $group: {
        _id: { module: '$module', topic: '$topic' },
        total: { $sum: 1 },
        correct: { $sum: { $cond: ['$isCorrect', 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        module: '$_id.module',
        topic: '$_id.topic',
        total: 1,
        accuracyPct: { $round: [{ $multiply: [{ $divide: ['$correct', '$total'] }, 100] }, 1] },
      },
    },
    { $sort: { module: 1, total: -1 } },
  ]);
}

module.exports = { getProgress, getWeakTopics, getTopicStats };
