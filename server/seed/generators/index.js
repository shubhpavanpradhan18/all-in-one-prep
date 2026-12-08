// Expands every template into a fixed set of unique question variants.
// Each template uses its own seeded random stream, so editing one template
// never changes the questions another produces, and re-running the seed
// script gives exactly the same questions.

const { makeRng, hashSeed, buildOptions, near } = require('./lib');
const aptitude = require('./aptitude');
const pseudocode = require('./pseudocode');

const VARIANTS = { aptitude: 30, cs_fundamentals: 25 };
const SEED_VERSION = 'v1'; // change to produce a completely fresh set

function expand(template) {
  const r = makeRng(hashSeed(`${SEED_VERSION}:${template.id}`));
  const target = VARIANTS[template.module];
  const out = [];
  const seen = new Set();
  for (let attempt = 0; attempt < target * 30 && out.length < target; attempt++) {
    const g = template.generate(r);
    if (seen.has(g.text)) continue;
    seen.add(g.text);
    const answer = String(g.answer);
    out.push({
      module: template.module,
      topic: template.topic,
      type: 'mcq',
      companyTier: template.companyTier,
      companyTags: template.companyTags,
      questionText: g.text,
      options: buildOptions(r, answer, g.distractors, g.fallback || near(Number(answer) || 0, 1)),
      correctAnswer: answer,
      explanation: g.explanation,
      templateId: template.id,
      check: () => template.check(g.p),
    });
  }
  return out;
}

const templates = [...aptitude, ...pseudocode];
const questions = templates.flatMap(expand);

module.exports = { templates, questions, VARIANTS };
