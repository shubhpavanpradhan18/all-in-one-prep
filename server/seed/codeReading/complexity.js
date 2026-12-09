// "What is the time complexity?" Each snippet counts its own steps and
// returns the count, so check() can run it at growing n and measure how
// the count grows, without trusting the answer key.
//
// Several shapes are classic traps: a doubling outer loop whose inner loop
// runs i times is O(n), not O(n log n); two loops one after another are
// O(n), not O(n²); halving recursion with two calls is O(n), not O(log n).

const { LANGS, LANG_NAMES, renderFunction, jsFunction } = require('./ir');

const TAGS = ['Amazon', 'TCS', 'Infosys', 'Capgemini'];
const C = { one: 'O(1)', log: 'O(log n)', sqrt: 'O(√n)', n: 'O(n)', nlog: 'O(n log n)', n2: 'O(n²)', n3: 'O(n³)', exp: 'O(2ⁿ)' };

const fn = (body, name = 'count_steps') => ({ name, params: [['n', 'int']], ret: 'int', body: [['let', 'count', 'int', '0'], ...body, ['ret', 'count']] });
const tick = ['inc', 'count', '1'];
const halveWhile = (v, from, inner) => [['let', v, 'int', from], ['while', `${v} > 0`, [...inner, ['set', v, `idiv(${v}, 2)`]]]];
const doubleWhile = (v, limit, inner) => [['let', v, 'int', '1'], ['while', `${v} < ${limit}`, [...inner, ['set', v, `${v} * 2`]]]];

// Each shape takes a small parameter k (so variants differ) and returns the function.
const shapes = [
  { key: 'linear-step', answer: C.n, wrong: [C.log, C.n2, C.one],
    build: (k) => fn([['for', 'i', '0', 'n', { step: k }, [tick]]]),
    why: (k) => `The loop jumps ${k} at a time, so it runs about n/${k} times. Constant factors are dropped: O(n).` },
  { key: 'square', answer: C.n2, wrong: [C.n, C.nlog, C.n3],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [tick]]]]]),
    why: () => 'For each of the n values of i, the inner loop runs n times: n × n = O(n²).' },
  { key: 'triangle', answer: C.n2, wrong: [C.nlog, C.n, C.n3],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [['for', 'j', k > 2 ? 'i + 1' : 'i', 'n', {}, [tick]]]]]),
    why: () => 'The inner loop runs n, n−1, n−2, … times. That adds up to about n²/2, which is still O(n²).' },
  { key: 'halving', answer: C.log, wrong: [C.n, C.sqrt, C.one],
    build: () => fn(halveWhile('i', 'n', [tick])),
    why: () => 'i is halved on every pass, so the loop runs about log₂ n times: O(log n).' },
  { key: 'doubling', answer: C.log, wrong: [C.n, C.nlog, C.sqrt],
    build: () => fn(doubleWhile('i', 'n', [tick])),
    why: () => 'i doubles on every pass (1, 2, 4, 8, …), so it reaches n after about log₂ n steps: O(log n).' },
  { key: 'n-times-log', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '0', 'n', {}, doubleWhile('j', 'n', [tick])]]),
    why: () => 'The outer loop runs n times and the inner doubling loop runs log n times each time: O(n log n).' },
  { key: 'root', answer: C.sqrt, wrong: [C.log, C.n, C.one],
    build: () => fn([['let', 'i', 'int', '1'], ['while', 'i * i <= n', [tick, ['inc', 'i', '1']]]]),
    why: () => 'The loop stops once i × i passes n, which happens when i is about √n: O(√n).' },
  { key: 'cube', answer: C.n3, wrong: [C.n2, C.exp, C.nlog],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [['for', 'k', '0', 'n', {}, [tick]]]]]]]),
    why: () => 'Three nested loops, each running n times: n × n × n = O(n³).' },
  { key: 'sequential', answer: C.n, wrong: [C.n2, C.nlog, C.log],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [tick]], ['for', 'j', '0', 'n', { step: k }, [tick]]]),
    why: () => 'The two loops run one after the other, not one inside the other, so their costs add: n + n = O(n), not O(n²).' },
  { key: 'fixed', answer: C.one, wrong: [C.n, C.log, C.n2],
    build: (k) => fn([['for', 'i', '0', String(50 * k), {}, [['inc', 'count', 'i % 3']]], ['inc', 'count', 'n % 7']]),
    why: (k) => `The loop always runs ${50 * k} times, whatever n is. Work that doesn't grow with n is O(1).` },
  { key: 'branching', answer: C.exp, wrong: [C.n2, C.n, C.nlog],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, n - 1) + fn(count_calls, n - 1)'],
    ] }),
    why: () => 'Each call makes two more calls on n − 1, so the number of calls doubles at every level: O(2ⁿ).' },
  { key: 'geometric', answer: C.n, wrong: [C.nlog, C.n2, C.log],
    build: () => fn(doubleWhile('i', 'n', [['for', 'j', '0', 'i', {}, [tick]]])),
    why: () => 'The inner loop runs 1 + 2 + 4 + … + (about n) times in total. That sum is less than 2n, so the whole thing is O(n), not O(n log n).' },
  { key: 'capped-inner', answer: C.n, wrong: [C.n2, C.nlog, C.one],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', String(10 * k), {}, [tick]]]]]),
    why: (k) => `The inner loop always runs ${10 * k} times, a constant, so the total is ${10 * k} × n = O(n).` },
  { key: 'log-each', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '1', 'n', { incl: true }, halveWhile('j', 'i', [tick])]]),
    why: () => 'For each i up to n, the inner loop halves j starting from i, taking about log i steps. Summed over all i that is O(n log n).' },
  { key: 'split', answer: C.n, wrong: [C.log, C.nlog, C.exp],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, idiv(n, 2)) + fn(count_calls, idiv(n, 2))'],
    ] }),
    why: () => 'Each call halves n but makes two calls. The levels have 1, 2, 4, … calls, down to about n calls at the bottom, so the total is O(n), not O(log n).' },
];

// Measures how the returned count grows as n doubles.
function classify(f) {
  if (f(20) / f(10) > 200) return C.exp;
  const ns = [64, 128, 256, 512];
  const vals = ns.map((n) => f(n));
  const ratios = vals.slice(1).map((v, i) => v / vals[i]);
  const g = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  if (g < 1.03) return C.one;
  if (g < 1.3) return C.log;
  if (g < 1.7) return C.sqrt;
  if (g < 2.12) return C.n;
  if (g < 3) return C.nlog;
  if (g < 6) return C.n2;
  return C.n3;
}

const template = {
  id: 'code-complexity', topic: 'Time Complexity', companyTier: 'B',
  count: shapes.length * LANGS.length,
  generate(r, i) {
    const shape = shapes[Math.floor(i / LANGS.length) % shapes.length];
    const lang = LANGS[(i + Math.floor(i / LANGS.length)) % LANGS.length];
    const k = r.int(2, 4);
    const lines = renderFunction(shape.build(k), lang);
    return {
      p: { key: shape.key, k },
      text: `What is the time complexity of this ${LANG_NAMES[lang]} function, in terms of n?\n\n${lines.map((l) => l.text).join('\n')}`,
      answer: shape.answer,
      distractors: shape.wrong,
      explanation: shape.why(k),
    };
  },
  check: ({ key, k }) => classify(jsFunction(shapes.find((s) => s.key === key).build(k))),
};

module.exports = [{ ...template, companyTags: TAGS }];
module.exports.shapes = shapes;
module.exports.classify = classify;
