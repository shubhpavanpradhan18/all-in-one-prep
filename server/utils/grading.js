// Pulled out of attemptController on purpose: this is the one piece of
// actual decision-making logic in the attempts flow, and keeping it as a
// pure function (no DB, no req/res) means it can be unit-tested directly
// without needing a database at all.
function isAnswerCorrect(question, answerGiven) {
  if (question.type === 'mcq') {
    return answerGiven === question.correctAnswer;
  }
  // Coding questions: real grading needs Judge0 (Phase 2). For now any
  // attempt on a coding question is logged but not auto-marked correct.
  return false;
}

module.exports = { isAnswerCorrect };
