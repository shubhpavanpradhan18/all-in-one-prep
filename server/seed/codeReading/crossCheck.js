// Runs the code comprehension questions in the real languages.
//   npm run seed:crosscheck        (needs python3, node, g++ and java)
//
// verify.js checks every answer through the JavaScript rendering. This
// script closes the remaining gap: it runs the exact code each student
// reads, in the language they read it in, and confirms it behaves the
// same. Predict-the-output programs must print the answer key; the
// functions in the other question kinds must return the same values as
// their JavaScript twins on every test input.
//
// It is slow (one compile per C++ or Java snippet), so it is a separate
// step from `npm test`. Run it after changing anything in seed/codeReading.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { LANGS, renderHarness, jsFunction } = require('./ir');
const { questions } = require('./index');
const bugs = require('./bugs');
const { shapes } = require('./complexity');
const { snippets, POOLS } = require('./purpose');

const LANG_OF = { Python: 'python', Java: 'java', 'C++': 'cpp', JavaScript: 'js' };
const TIMEOUT = 20000;
const norm = (s) => String(s).replace(/\r/g, '').trim().split('\n').map((l) => l.trim()).join('\n')
  .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false')
  // "No value yet" sentinels print differently per language but mean the same.
  .replace(/-Infinity|-inf\b|-2147483648/g, '-INF').replace(/(^|[^-\w])(Infinity|inf|2147483647)\b/gm, '$1INF');

function sh(cmd, args, cwd) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd, timeout: TIMEOUT, maxBuffer: 1 << 24 }, (err, stdout, stderr) => resolve({ err, stdout, stderr }));
  });
}

// Runs one source file and resolves to its standard output.
async function run(lang, code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cr-'));
  try {
    const file = { python: 'main.py', js: 'main.js', cpp: 'main.cpp', java: 'Main.java' }[lang];
    fs.writeFileSync(path.join(dir, file), code);
    let res;
    if (lang === 'python') res = await sh('python3', [file], dir);
    else if (lang === 'js') res = await sh('node', [file], dir);
    else if (lang === 'java') res = await sh('java', [file], dir);
    else {
      const c = await sh('g++', ['-std=c++17', '-O1', '-o', 'main', file], dir);
      if (c.err) return { error: `compile: ${c.stderr.split('\n').slice(0, 4).join(' | ')}` };
      res = await sh('./main', [], dir);
    }
    if (res.err) return { error: `${res.err.killed ? 'timed out' : 'failed'}: ${(res.stderr || '').split('\n').filter((l) => !l.startsWith('Picked up')).slice(0, 3).join(' | ')}` };
    return { out: res.stdout };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- jobs
const jobs = [];
const codeOf = (q) => q.questionText.slice(q.questionText.indexOf('\n\n') + 2);

// 1. Predict the output: the shown program must print the answer key.
for (const q of questions.filter((x) => x.topic === 'Predict the Output')) {
  jobs.push({ label: `${q.templateId} (${q.subtopic})`, lang: LANG_OF[q.subtopic], code: codeOf(q), expect: q.correctAnswer });
}

// 2. Functions: each version in each language must match the JavaScript version.
function fnJobs(label, fn, inputs, versions) {
  for (const version of versions) {
    const f = jsFunction(fn, version);
    const expect = inputs.map((args) => {
      let v; try { v = f(...args.map((a) => (Array.isArray(a) ? [...a] : a))); } catch { v = 'error'; }
      return String(v);
    }).join('\n');
    if (expect.includes('error')) continue; // JS itself rejects it; nothing to compare
    for (const lang of LANGS.filter((l) => l !== 'js')) {
      jobs.push({ label: `${label} [${version}] (${lang})`, lang, code: renderHarness(fn, inputs, lang, version), expect });
    }
  }
}

// Every version name (bug, fix, w1…) used anywhere in a function.
function versionsOf(fn) {
  const keys = new Set();
  (function walk(x) {
    if (!x || typeof x !== 'object') return;
    if (x.variants) { Object.keys(x.variants).forEach((k) => keys.add(k)); Object.values(x.variants).forEach(walk); }
    if (Array.isArray(x)) x.forEach(walk);
  })(fn.body);
  return [...keys];
}

for (const fam of bugs.families) {
  const fn = bugs.buildFn(fam);
  const versions = versionsOf(fn);
  let seed = fam.key.length * 7919;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  fnJobs(`bug:${fam.key}`, fn, fam.tests(rnd).slice(0, 25), versions);
}

for (const s of shapes) {
  const ns = s.key === 'branching' ? [1, 2, 5, 10, 14] : [1, 2, 7, 16, 33, 100];
  fnJobs(`complexity:${s.key}`, s.build(3), ns.map((n) => [n]), ['default']);
}

for (const sn of snippets) {
  let seed = sn.answer.length * 131;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let inputs = POOLS[sn.pool].inputs(rnd);
  if (sn.small) inputs = inputs.filter(([n]) => n <= 40);
  fnJobs(`purpose:${sn.answer.slice(8, 40)}`, sn.fn, inputs.slice(0, 30), ['default']);
}

// ---------------------------------------------------------------- run with a small pool
// Optional filter: node crossCheck.js bug:second  runs only matching snippets.
const only = process.argv[2];
if (only) jobs.splice(0, jobs.length, ...jobs.filter((j) => j.label.includes(only)));

(async () => {
  const width = Math.max(1, os.cpus().length);
  const failures = [];
  let done = 0;
  const started = Date.now();
  async function worker() {
    while (jobs.length) {
      const job = jobs.shift();
      const res = await run(job.lang, job.code);
      if (res.error) failures.push(`${job.label}: ${res.error}`);
      else if (norm(res.out) !== norm(job.expect)) failures.push(`${job.label}: printed "${norm(res.out).slice(0, 60)}", expected "${norm(job.expect).slice(0, 60)}"`);
      if (++done % 50 === 0) console.log(`  ${done} run…`);
    }
  }
  const total = jobs.length;
  console.log(`Cross-checking ${total} snippets in their real languages…`);
  await Promise.all(Array.from({ length: width }, worker));
  console.log(`${total} runs in ${Math.round((Date.now() - started) / 1000)}s, ${failures.length} failed`);
  failures.slice(0, 40).forEach((f) => console.log(`  ✗ ${f}`));
  process.exit(failures.length ? 1 : 0);
})();
