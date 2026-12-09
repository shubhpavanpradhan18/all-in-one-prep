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
  { key: 'linear-step', tier: 'A', answer: C.n, wrong: [C.log, C.n2, C.one],
    build: (k) => fn([['for', 'i', '0', 'n', { step: k }, [tick]]]),
    why: (k) => `The loop jumps ${k} at a time, so it runs about n/${k} times. Constant factors are dropped: O(n).` },
  { key: 'square', tier: 'A', answer: C.n2, wrong: [C.n, C.nlog, C.n3],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [tick]]]]]),
    why: () => 'For each of the n values of i, the inner loop runs n times: n × n = O(n²).' },
  { key: 'triangle', tier: 'B', answer: C.n2, wrong: [C.nlog, C.n, C.n3],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [['for', 'j', k > 2 ? 'i + 1' : 'i', 'n', {}, [tick]]]]]),
    why: () => 'The inner loop runs n, n−1, n−2, … times. That adds up to about n²/2, which is still O(n²).' },
  { key: 'halving', tier: 'A', answer: C.log, wrong: [C.n, C.sqrt, C.one],
    build: () => fn(halveWhile('i', 'n', [tick])),
    why: () => 'i is halved on every pass, so the loop runs about log₂ n times: O(log n).' },
  { key: 'doubling', tier: 'B', answer: C.log, wrong: [C.n, C.nlog, C.sqrt],
    build: () => fn(doubleWhile('i', 'n', [tick])),
    why: () => 'i doubles on every pass (1, 2, 4, 8, …), so it reaches n after about log₂ n steps: O(log n).' },
  { key: 'n-times-log', tier: 'B', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '0', 'n', {}, doubleWhile('j', 'n', [tick])]]),
    why: () => 'The outer loop runs n times and the inner doubling loop runs log n times each time: O(n log n).' },
  { key: 'root', tier: 'B', answer: C.sqrt, wrong: [C.log, C.n, C.one],
    build: () => fn([['let', 'i', 'int', '1'], ['while', 'i * i <= n', [tick, ['inc', 'i', '1']]]]),
    why: () => 'The loop stops once i × i passes n, which happens when i is about √n: O(√n).' },
  { key: 'cube', tier: 'A', answer: C.n3, wrong: [C.n2, C.exp, C.nlog],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [['for', 'k', '0', 'n', {}, [tick]]]]]]]),
    why: () => 'Three nested loops, each running n times: n × n × n = O(n³).' },
  { key: 'sequential', tier: 'B', answer: C.n, wrong: [C.n2, C.nlog, C.log],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [tick]], ['for', 'j', '0', 'n', { step: k }, [tick]]]),
    why: () => 'The two loops run one after the other, not one inside the other, so their costs add: n + n = O(n), not O(n²).' },
  { key: 'fixed', tier: 'A', answer: C.one, wrong: [C.n, C.log, C.n2],
    build: (k) => fn([['for', 'i', '0', String(50 * k), {}, [['inc', 'count', 'i % 3']]], ['inc', 'count', 'n % 7']]),
    why: (k) => `The loop always runs ${50 * k} times, whatever n is. Work that doesn't grow with n is O(1).` },
  { key: 'branching', tier: 'C', answer: C.exp, wrong: [C.n2, C.n, C.nlog],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, n - 1) + fn(count_calls, n - 1)'],
    ] }),
    why: () => 'Each call makes two more calls on n − 1, so the number of calls doubles at every level: O(2ⁿ).' },
  { key: 'geometric', tier: 'D', answer: C.n, wrong: [C.nlog, C.n2, C.log],
    build: () => fn(doubleWhile('i', 'n', [['for', 'j', '0', 'i', {}, [tick]]])),
    why: () => 'The inner loop runs 1 + 2 + 4 + … + (about n) times in total. That sum is less than 2n, so the whole thing is O(n), not O(n log n).' },
  { key: 'capped-inner', tier: 'C', answer: C.n, wrong: [C.n2, C.nlog, C.one],
    build: (k) => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', String(10 * k), {}, [tick]]]]]),
    why: (k) => `The inner loop always runs ${10 * k} times, a constant, so the total is ${10 * k} × n = O(n).` },
  { key: 'log-each', tier: 'C', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '1', 'n', { incl: true }, halveWhile('j', 'i', [tick])]]),
    why: () => 'For each i up to n, the inner loop halves j starting from i, taking about log i steps. Summed over all i that is O(n log n).' },
  { key: 'split', tier: 'D', answer: C.n, wrong: [C.log, C.nlog, C.exp],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, idiv(n, 2)) + fn(count_calls, idiv(n, 2))'],
    ] }),
    why: () => 'Each call halves n but makes two calls. The levels have 1, 2, 4, … calls, down to about n calls at the bottom, so the total is O(n), not O(log n).' },

  { key: 'count-down', tier: 'A', answer: C.n, wrong: [C.log, C.one, C.n2],
    build: () => fn([['for', 'i', 'n', '1', { step: -1, incl: true }, [tick]]]),
    why: () => 'Counting down from n to 1 is still n steps: O(n). The direction of a loop does not change its cost.' },
  { key: 'thirds', tier: 'B', answer: C.log, wrong: [C.n, C.sqrt, C.one],
    build: () => fn([['while', 'n > 1', [tick, ['set', 'n', 'idiv(n, 3)']]]]),
    why: () => 'n shrinks to a third each time, so the loop runs about log₃ n times. Log bases differ only by a constant: O(log n).' },
  { key: 'n-times-log3', tier: 'B', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '0', 'n', {}, [['let', 'k', 'int', '1'], ['while', 'k < n', [tick, ['set', 'k', 'k * 3']]]]]]),
    why: () => 'The outer loop runs n times and the inner loop multiplies k by 3 until it reaches n, about log₃ n steps: O(n log n).' },
  { key: 'rec-linear', tier: 'B', answer: C.n, wrong: [C.exp, C.log, C.n2],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 0', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, n - 1)'],
    ] }),
    why: () => 'Each call makes one call on n − 1, so there are n + 1 calls in a chain: O(n).' },
  { key: 'rec-halving', tier: 'B', answer: C.log, wrong: [C.n, C.nlog, C.one],
    build: () => ({ name: 'count_calls', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['ret', '1 + fn(count_calls, idiv(n, 2))'],
    ] }),
    why: () => 'One call on half of n each time, like binary search: about log₂ n calls, O(log n).' },
  { key: 'linear-then-square', tier: 'B', answer: C.n2, wrong: [C.n, C.n3, C.nlog],
    build: () => fn([['for', 'i', '0', 'n', {}, [tick]], ['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [tick]]]]]),
    why: () => 'n + n² steps. The biggest term wins, so it is O(n²).' },
  { key: 'times-ten', tier: 'B', answer: C.n2, wrong: [C.n3, C.n, C.nlog],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [['for', 'k', '0', '10', {}, [tick]]]]]]]),
    why: () => 'There are three loops, but the innermost always runs 10 times. 10 × n × n is O(n²), not O(n³).' },
  { key: 'half-nested', tier: 'B', answer: C.n2, wrong: [C.nlog, C.n, C.n3],
    build: () => fn([['for', 'i', '0', 'n', { step: 2 }, [['for', 'j', '0', 'i', {}, [tick]]]]]),
    why: () => 'The outer loop runs n/2 times and the inner loop up to n times: about n²/4 steps, still O(n²).' },
  { key: 'window', tier: 'C', answer: C.n, wrong: [C.n2, C.nlog, C.one],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', 'i', 'i + 3', {}, [tick]]]]]),
    why: () => 'It looks nested, but the inner loop always runs exactly 3 times (from i to i + 3). 3n steps is O(n).' },
  { key: 'early-break', tier: 'C', answer: C.n, wrong: [C.n2, C.nlog, C.log],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'n', {}, [tick, ['if', 'j == 2', [['break']]]]]]]]),
    why: () => 'The inner loop breaks when j reaches 2, so it never runs more than 3 times, whatever n is. The total is 3n: O(n).' },
  { key: 'log-of-square', tier: 'C', answer: C.log, wrong: [C.n2, C.n, C.nlog],
    build: () => fn([['let', 'j', 'int', 'n * n'], ['while', 'j > 0', [tick, ['set', 'j', 'idiv(j, 2)']]]]),
    why: () => 'j starts at n² and halves each time, so the loop runs log₂(n²) = 2 log₂ n times. Constants drop: O(log n).' },
  { key: 'cube-by-square', tier: 'C', answer: C.n3, wrong: [C.n2, C.exp, C.nlog],
    build: () => fn([['for', 'i', '0', 'n', {}, [['for', 'j', '0', 'i * i', {}, [tick]]]]]),
    why: () => 'For each i the inner loop runs i² times. Adding up 0² + 1² + … + (n−1)² gives about n³/3: O(n³).' },
  { key: 'rec-quadratic', tier: 'C', answer: C.n2, wrong: [C.n, C.exp, C.nlog],
    build: () => ({ name: 'count_steps', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 0', [['ret', '0']]],
      ['let', 'count', 'int', '0'],
      ['for', 'i', '0', 'n', {}, [tick]],
      ['ret', 'count + fn(count_steps, n - 1)'],
    ] }),
    why: () => 'Each call loops n times and then calls itself on n − 1: n + (n−1) + … + 1 ≈ n²/2 steps, O(n²).' },
  { key: 'harmonic', tier: 'D', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => fn([['for', 'i', '1', 'n', { incl: true }, [['let', 'j', 'int', '0'], ['while', 'j < n', [tick, ['inc', 'j', 'i']]]]]]),
    why: () => 'The inner loop takes about n/i steps for each i. n/1 + n/2 + n/3 + … + n/n = n × (1 + 1/2 + … + 1/n) ≈ n ln n, so O(n log n). This is how the Sieve of Eratosthenes is analysed.' },
  { key: 'merge-like', tier: 'D', answer: C.nlog, wrong: [C.n2, C.n, C.log],
    build: () => ({ name: 'count_steps', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n <= 1', [['ret', '1']]],
      ['let', 'count', 'int', '0'],
      ['for', 'i', '0', 'n', {}, [tick]],
      ['ret', 'count + fn(count_steps, idiv(n, 2)) + fn(count_steps, idiv(n, 2))'],
    ] }),
    why: () => 'Two calls on half the input plus n work per call, like merge sort: T(n) = 2T(n/2) + n. There are log n levels, each doing about n work: O(n log n).' },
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
      tier: shape.tier,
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
