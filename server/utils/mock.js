// Mock test logic with no database or HTTP in it, so it can be unit-tested:
// section timing, closing expired sections, and scoring.

const GRACE_MS = 5000;   // network delay allowance after a deadline
const CODING_MARKS = 5;  // a coding problem is worth 5 marks, scaled by tests passed

function startSection(section, at) {
  section.startedAt = at;
  section.deadline = new Date(at.getTime() + section.minutes * 60000);
}

const isOpen = (section, now) => !section.submittedAt && now.getTime() <= section.deadline.getTime() + GRACE_MS;

// Closes every section whose time ran out. The next section starts when the
// previous one's time ended, so a student who walks away finds the whole
// test over, exactly as in a real proctored test. Returns true when the
// last section has closed and the test should be graded.
function closeExpired(attempt, now) {
  let changed = false;
  while (attempt.status === 'active' && attempt.current < attempt.sections.length) {
    const s = attempt.sections[attempt.current];
    if (isOpen(s, now)) break;
    if (!s.submittedAt) { s.submittedAt = s.deadline; s.timedOut = true; }
    attempt.current += 1;
    changed = true;
    if (attempt.current < attempt.sections.length) startSection(attempt.sections[attempt.current], s.submittedAt);
  }
  return { changed, done: attempt.status === 'active' && attempt.current >= attempt.sections.length };
}

// The student finishes the current section early.
function submitSection(attempt, now) {
  const s = attempt.sections[attempt.current];
  s.submittedAt = now;
  attempt.current += 1;
  if (attempt.current < attempt.sections.length) startSection(attempt.sections[attempt.current], now);
  return { done: attempt.current >= attempt.sections.length };
}

// Ends the test now: the current section is submitted and later ones are
// left unanswered.
function endTest(attempt, now) {
  for (let i = attempt.current; i < attempt.sections.length; i++) {
    const s = attempt.sections[i];
    if (!s.startedAt) { s.startedAt = now; s.deadline = now; }
    if (!s.submittedAt) s.submittedAt = now;
  }
  attempt.current = attempt.sections.length;
}

const answerFor = (section, questionId) => section.answers.find((a) => String(a.questionId) === String(questionId));

// Marks per section and per question, plus a topic breakdown.
// questionsById maps id -> { topic, correctAnswer, explanation, questionText, options, type }.
function scoreAttempt(attempt, questionsById) {
  let marks = 0, maxMarks = 0;
  const topics = new Map();
  const sections = attempt.sections.map((s) => {
    let sMarks = 0, sMax = 0, attempted = 0, correct = 0;
    const items = s.questionIds.map((id) => {
      const q = questionsById.get(String(id)) || {};
      const a = answerFor(s, id);
      let gained = 0, max = 1, isCorrect = false, wasAttempted = false;
      if (s.kind === 'coding') {
        max = CODING_MARKS;
        wasAttempted = !!(a && a.total);
        if (wasAttempted) { gained = Math.round((CODING_MARKS * a.passed / a.total) * 10) / 10; isCorrect = a.passed === a.total; }
      } else {
        wasAttempted = !!(a && a.answer);
        isCorrect = wasAttempted && a.answer === q.correctAnswer;
        gained = isCorrect ? 1 : 0;
      }
      sMarks += gained; sMax += max;
      if (wasAttempted) attempted++;
      if (isCorrect) correct++;
      if (q.topic) {
        const t = topics.get(q.topic) || { topic: q.topic, total: 0, correct: 0 };
        t.total++; if (isCorrect) t.correct++; topics.set(q.topic, t);
      }
      return {
        questionId: String(id), module: q.module, topic: q.topic, type: q.type, questionText: q.questionText, options: q.options,
        yourAnswer: a?.answer || null, correctAnswer: s.kind === 'mcq' ? q.correctAnswer : undefined,
        passed: a?.passed, total: a?.total, verdict: a?.verdict, language: a?.language,
        attempted: wasAttempted, isCorrect, marks: gained, maxMarks: max, explanation: q.explanation,
      };
    });
    marks += sMarks; maxMarks += sMax;
    const timeUsedSec = s.startedAt && s.submittedAt ? Math.max(0, Math.round((new Date(s.submittedAt) - new Date(s.startedAt)) / 1000)) : 0;
    return {
      name: s.name, kind: s.kind, minutes: s.minutes, marks: Math.round(sMarks * 10) / 10, maxMarks: sMax,
      questions: s.questionIds.length, attempted, correct, timeUsedSec, timedOut: !!s.timedOut, items,
    };
  });
  return {
    marks: Math.round(marks * 10) / 10,
    maxMarks,
    pct: maxMarks ? Math.round((marks / maxMarks) * 1000) / 10 : 0,
    sections,
    topics: [...topics.values()].map((t) => ({ ...t, pct: Math.round((t.correct / t.total) * 100) })).sort((x, y) => x.pct - y.pct),
  };
}

module.exports = { GRACE_MS, CODING_MARKS, startSection, isOpen, closeExpired, submitSection, endTest, answerFor, scoreAttempt };
