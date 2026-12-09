// The code comprehension round: read code, don't write it.
//
// Four kinds of question, each shown in Python, Java, C++ or JavaScript:
//   Predict the Output  - what does this program print?
//   Find the Bug        - which line is wrong?
//   Fix the Bug         - which replacement line fixes it?
//   Time Complexity     - how does the work grow with n?
//   Code Purpose        - what does this function do?
//
// Every template has an independent check(), and crossCheck.js runs the
// same snippets in all four real languages.

const { makeRng, hashSeed } = require('../generators/lib');

const MODULE = 'code_reading';
const DEFAULT_COUNT = 24; // questions per template when it doesn't set its own
const SEED_VERSION = 'v1';

const templates = [
  ...require('./output'),
  ...require('./bugs'),
  ...require('./complexity'),
  ...require('./purpose'),
];

const languageOf = (text) => (text.match(/\b(Python|JavaScript|Java|C\+\+)(?=\s)/) || [])[1];

// Three distinct wrong options. Templates may offer more than three (the
// first three distinct ones win). If slips collide, numeric answers fall
// back to neighbours of the last number; anything else skips the variant.
function wrongOptions(answer, distractors) {
  const wrong = [];
  for (const d of distractors.map(String)) if (d !== answer && !wrong.includes(d) && wrong.length < 3) wrong.push(d);
  const m = answer.match(/^(.*?)(-?\d+)$/);
  for (let i = 1; m && wrong.length < 3 && i < 20; i++) {
    const s = `${m[1]}${Number(m[2]) + (i % 2 ? 1 : -1) * Math.ceil(i / 2)}`;
    if (s !== answer && !wrong.includes(s)) wrong.push(s);
  }
  return wrong.length === 3 ? wrong : null;
}

// Options stay in a seeded random order, so the answer isn't always first.
function expand(template) {
  const r = makeRng(hashSeed(`${SEED_VERSION}:${template.id}`));
  const target = template.count || DEFAULT_COUNT;
  const out = [];
  const seen = new Set();
  for (let i = 0; i < target * 30 && out.length < target; i++) {
    const g = template.generate(r, out.length);
    const answer = String(g.answer);
    const wrong = wrongOptions(answer, g.distractors);
    if (seen.has(g.text) || !wrong) continue;
    seen.add(g.text);
    out.push({
      module: MODULE,
      topic: template.topic,
      subtopic: languageOf(g.text),
      type: 'mcq',
      companyTier: g.tier || template.companyTier,
      companyTags: template.companyTags,
      questionText: g.text,
      options: r.shuffle([answer, ...wrong]),
      correctAnswer: answer,
      explanation: g.explanation,
      templateId: template.id,
      check: () => template.check(g.p),
    });
  }
  // Templates that list their questions one by one must produce every one;
  // a shortfall means a variant was rejected and needs fixing, not hiding.
  if (template.count && out.length < template.count) {
    throw new Error(`${template.id}: produced ${out.length} of ${template.count} questions`);
  }
  return out;
}

const questions = templates.flatMap(expand);

module.exports = { templates, questions, MODULE };
