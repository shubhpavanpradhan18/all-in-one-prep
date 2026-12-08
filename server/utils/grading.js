// Pulled out of attemptController on purpose: this is the one piece of
// actual decision-making logic in the attempts flow, and keeping it as a
// pure function (no DB, no req/res) means it can be unit-tested directly
// without needing a database at all.
function isAnswerCorrect(question, answerGiven) {
  if (question.type === 'mcq') {
    return answerGiven === question.correctAnswer;
  }
  // Coding questions are graded by running the code (codeController), never
  // through this path.
  return false;
}

module.exports = { isAnswerCorrect };
