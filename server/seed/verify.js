// Checks every seed question before it can reach students.
//   npm run seed:verify
//
// MCQs:   well-formed, answer is one of the options, and where a `check()`
//         or `run()` exists, the independently computed answer matches.
// Coding: the reference solution passes every test, and where a brute-force
//         solution exists, both agree on hundreds of random inputs.
//
// Exits with code 1 on any failure, so it can gate CI or the seed script.

const questions = require('./index');
const patterns = require('./patterns');

const MODULES = ['aptitude', 'dsa', 'cs_fundamentals', 'code_reading', 'system_design', 'business'];
const TIERS = ['A', 'B', 'C', 'D'];
const RANDOM_TRIALS = 300;

const failures = [];
const stats = { mcq: 0, computed: 0, humanReview: [], coding: 0, tests: 0, randomChecks: 0 };
const fail = (q, msg) => failures.push(`${q.module}/${q.topic}: ${msg}\n    "${(q.questionText || '').split('\n')[0].slice(0, 70)}"`);
const clean = (s) => String(s).trim().replace(/\r/g, '');

const companies = new Set(patterns.map((p) => p.company));

for (const q of questions) {
  if (!MODULES.includes(q.module)) fail(q, `bad module ${q.module}`);
  if (!TIERS.includes(q.companyTier)) fail(q, `bad tier ${q.companyTier}`);
  if (!q.topic || !q.questionText || !q.explanation) fail(q, 'missing topic, text or explanation');
  for (const c of q.companyTags || []) if (!companies.has(c)) fail(q, `company tag "${c}" has no pattern entry`);

  if (q.type === 'mcq') {
    stats.mcq++;
    if (!Array.isArray(q.options) || q.options.length !== 4) fail(q, 'MCQ needs exactly 4 options');
    if (new Set(q.options).size !== q.options.length) fail(q, 'duplicate options');
    if (!q.options.includes(q.correctAnswer)) fail(q, `answer "${q.correctAnswer}" is not one of the options`);
    const compute = q.check || q.run;
    if (compute) {
      stats.computed++;
      let got;
      try { got = compute(); } catch (e) { got = `threw ${e.message}`; }
      if (clean(got) !== clean(q.correctAnswer)) fail(q, `computed answer "${got}" ≠ answer key "${q.correctAnswer}"`);
    } else {
      stats.humanReview.push(`${q.topic}: ${q.questionText.split('\n')[0].slice(0, 60)}`);
    }
  } else if (q.type === 'coding') {
    stats.coding++;
    if (!q.tests || q.tests.length < 3) fail(q, 'needs at least 3 tests');
    for (const t of q.tests || []) {
      stats.tests++;
      let got;
      try { got = q.solve(t.input); } catch (e) { got = `threw ${e.message}`; }
      if (clean(got) !== clean(t.expectedOutput)) fail(q, `reference solution gave "${got}" for input ${JSON.stringify(t.input)}, expected "${t.expectedOutput}"`);
      // bruteOnTests: false marks a brute force that only works on small inputs;
      // it still runs on every random input below.
      if (q.brute && q.bruteOnTests !== false) {
        const b = q.brute(t.input);
        if (clean(b) !== clean(t.expectedOutput)) fail(q, `brute force gave "${b}" for input ${JSON.stringify(t.input)}, expected "${t.expectedOutput}"`);
      }
    }
    if (q.brute && q.randomInput) {
      for (let i = 0; i < (q.randomTrials || RANDOM_TRIALS); i++) {
        const input = q.randomInput();
        const a = clean(q.solve(input)); const b = clean(q.brute(input));
        stats.randomChecks++;
        if (a !== b) { fail(q, `solution and brute force disagree on ${JSON.stringify(input)}: "${a}" vs "${b}"`); break; }
      }
    }
  } else {
    fail(q, `unknown type ${q.type}`);
  }
}

// Duplicate question texts would show twice to students.
const seenText = new Set();
for (const q of questions) {
  if (seenText.has(q.questionText)) fail(q, 'duplicate question text');
  seenText.add(q.questionText);
}

const byModule = {};
for (const q of questions) {
  byModule[q.module] = byModule[q.module] || { A: 0, B: 0, C: 0, D: 0 };
  byModule[q.module][q.companyTier]++;
}

console.log(`Questions: ${questions.length}`);
for (const [m, t] of Object.entries(byModule)) console.log(`  ${m.padEnd(16)} A:${t.A} B:${t.B} C:${t.C} D:${t.D}`);
console.log(`MCQs: ${stats.mcq} (${stats.computed} answers recomputed in code, ${stats.humanReview.length} need a human check)`);
console.log(`Coding: ${stats.coding} problems, ${stats.tests} tests passed by the reference solution, ${stats.randomChecks} random cross-checks`);
console.log(`Company patterns: ${patterns.length}`);

// Templates that couldn't produce their full set of distinct variants.
const { templates, VARIANTS } = require('./generators');
const perTemplate = {};
for (const q of questions) if (q.templateId) perTemplate[q.templateId] = (perTemplate[q.templateId] || 0) + 1;
console.log(`Generator templates: ${templates.length}`);
const short = templates.filter((t) => (perTemplate[t.id] || 0) < VARIANTS[t.module]);
for (const t of short) console.log(`  note: ${t.id} produced ${perTemplate[t.id] || 0} of ${VARIANTS[t.module]} variants (limited by how many distinct versions exist)`);

if (process.argv.includes('--list-review')) {
  console.log('\nAnswer keys to check by hand:');
  for (const r of stats.humanReview) console.log(`  - ${r}`);
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('\nAll checks passed.');
