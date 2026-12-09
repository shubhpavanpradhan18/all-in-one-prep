// Collects all seed questions: hand-written ones plus generated variants.
// A generated variant that happens to match a hand-written question's text
// is dropped, so students never see the same question twice.

const handWritten = [
  ...require('./questions/aptitude'),
  ...require('./questions/readingComprehension'),
  ...require('./questions/csFundamentals'),
  ...require('./questions/dsa'),
  ...require('./questions/dsaBatch1'),
  ...require('./questions/dsaBatch2'),
  ...require('./questions/dsaBatch3'),
  ...require('./questions/dsaBatch4'),
  ...require('./questions/dsaBatch5'),
  ...require('./questions/systemDesign'),
  ...require('./questions/business'),
  ...require('./designCases').questions,
];
const handTexts = new Set(handWritten.map((q) => q.questionText));
const generated = [
  ...require('./generators').questions,
  ...require('./codeReading').questions,
].filter((q) => !handTexts.has(q.questionText));

module.exports = [...handWritten, ...generated];
