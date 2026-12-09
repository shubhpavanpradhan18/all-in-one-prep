// Expands every template into a fixed set of unique question variants.
// Each template uses its own seeded random stream, so editing one template
// never changes the questions another produces, and re-running the seed
// script gives exactly the same questions.

const { makeRng, hashSeed, buildOptions, near } = require('./lib');
const aptitude = require('./aptitude');
const pseudocode = require('./pseudocode');
const verbal = require('./verbal');
const systemDesign = require('./systemDesign');
const business = require('./business');
const drillFamilies = [...require('./dsaDrills'), ...require('./dsaDrills2')];
const { problem } = require('../questions/dsaHelpers');

const VARIANTS = { aptitude: 30, cs_fundamentals: 25, dsa: 30, system_design: 25, business: 25 };
const SEED_VERSION = 'v1'; // change to produce a completely fresh set

function expand(template) {
  const r = makeRng(hashSeed(`${SEED_VERSION}:${template.id}`));
  const target = VARIANTS[template.module];
  const out = [];
  const seen = new Set();
  for (let attempt = 0; attempt < target * 30 && out.length < target; attempt++) {
    const g = template.generate(r);
    // Some templates share one question line (e.g. "Choose the correctly
    // spelt word") and differ only in options; they give a textKey.
    const key = g.textKey || g.text;
    if (seen.has(key)) continue;
    seen.add(key);
    const answer = String(g.answer);
    out.push({
      module: template.module,
      topic: template.topic,
      type: 'mcq',
      companyTier: template.companyTier,
      companyTags: template.companyTags,
      questionText: g.text,
      // Error spotting keeps its options in sentence order.
      options: g.options || buildOptions(r, answer, g.distractors, g.fallback || near(Number(answer) || 0, 1)),
      correctAnswer: answer,
      explanation: g.explanation,
      templateId: template.id,
      check: () => template.check(g.p),
    });
  }
  return out;
}

// DSA drills: cycle through the family's stories so each gets an equal
// share of variants. Every variant has its own generated tests (two small
// ones shown as examples, the family's edge cases, and medium and large
// hidden ones). Expected outputs come from the reference solution, and
// verify.js re-checks every test against the brute-force solution.
function expandDrill(family) {
  const r = makeRng(hashSeed(`${SEED_VERSION}:${family.id}`));
  const out = [];
  const seen = new Set();
  for (let v = 0; v < VARIANTS.dsa * 5 && out.length < VARIANTS.dsa; v++) {
    const story = family.stories[v % family.stories.length](r);
    const inputs = [family.gen(r, 'small'), family.gen(r, 'small'), ...family.edges,
      family.gen(r, 'medium'), family.gen(r, 'medium'), family.gen(r, 'large')];
    const unique = [...new Set(inputs)];
    const tests = unique.map((input) => ({ input, expectedOutput: family.solve(input) }));
    const plain = story.hint === 'The plain version of the pattern.';
    const q = problem({
      title: story.title,
      statement: story.statement,
      inputFormat: story.inputFormat,
      outputFormat: story.outputFormat,
      constraints: family.constraints,
      exampleCount: 2,
      topic: family.topic,
      companyTier: family.companyTier,
      companyTags: family.companyTags,
      tests,
      explanation: plain
        ? `This is the plain form of the ${family.technique} pattern. ${family.explain}`
        : `This is ${family.technique} in disguise. ${story.hint} ${family.explain}`,
      solve: family.solve,
      brute: family.brute,
      randomInput: () => family.gen(makeRng(Math.floor(Math.random() * 2 ** 31)), 'small'),
      randomTrials: 15, // the family shares one solve/brute, so a few per variant is plenty
      templateId: family.id,
    });
    if (seen.has(q.questionText)) continue;
    seen.add(q.questionText);
    out.push(q);
  }
  return out;
}

const templates = [...aptitude, ...verbal, ...pseudocode, ...systemDesign, ...business, ...drillFamilies.map((f) => ({ ...f, module: 'dsa' }))];
const questions = [...[...aptitude, ...verbal, ...pseudocode, ...systemDesign, ...business].flatMap(expand), ...drillFamilies.flatMap(expandDrill)];

module.exports = { templates, questions, VARIANTS };
