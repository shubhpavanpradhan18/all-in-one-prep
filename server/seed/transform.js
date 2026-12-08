// Turns a seed entry into a Question document: keeps only schema fields and
// drops the verification helpers (check, run, solve, brute, randomInput).

function toQuestionDoc(q, { createdBy, approve = false }) {
  return {
    module: q.module,
    topic: q.topic,
    subtopic: q.subtopic,
    type: q.type,
    companyTier: q.companyTier,
    companyTags: q.companyTags || [],
    questionText: q.questionText,
    options: q.type === 'mcq' ? q.options : undefined,
    correctAnswer: q.type === 'mcq' ? q.correctAnswer : undefined,
    explanation: q.explanation,
    codeTemplate: q.codeTemplate,
    testCases: q.type === 'coding' ? q.testCases : undefined,
    sampleCount: q.type === 'coding' ? q.sampleCount || 1 : undefined,
    templateId: q.templateId,
    // Hand-written by AI or produced by a generator template to match
    // researched test patterns, then machine-checked. Not marked as asked in
    // a real interview: only a senior's or student's confirmed report earns
    // that badge.
    source: 'ai-generated',
    verified: false,
    status: approve ? 'approved' : 'pending',
    createdBy,
  };
}

module.exports = { toQuestionDoc };
