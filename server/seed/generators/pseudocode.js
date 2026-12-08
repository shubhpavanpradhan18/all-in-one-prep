// Pseudocode output-prediction templates, matching the pseudocode sections
// of Infosys, Accenture and Capgemini.
//
// generate(r) writes a small program and computes its output directly in
// JavaScript. check(p) runs the program *text* through the pseudocode
// interpreter, so the code students read is what gets verified.
// Wrong options come from real slips: off-by-one bounds, a missed
// `continue`, the wrong base case, normal instead of integer division.

const { runPseudocode } = require('./pseudoInterpreter');
const { near, gcd } = require('./lib');

const TAGS = ['Infosys', 'Accenture', 'Capgemini'];
const ind = (n) => '    '.repeat(n);
const text = (code, note) => `What is printed?${note ? ` (${note})` : ''}\n\n${code}`;
const check = ({ code }) => runPseudocode(code);

const templates = [
  {
    id: 'pc-loop-skip', companyTier: 'A',
    generate(r) {
      const n = r.int(8, 20), k = r.int(2, 5);
      const code = [`Integer sum = 0`, `for (i = 1 to ${n})`, `${ind(1)}if (i mod ${k} == 0)`, `${ind(2)}continue`, `${ind(1)}sum = sum + i`, `end for`, `Print sum`].join('\n');
      let ans = 0, skipped = 0; for (let i = 1; i <= n; i++) { if (i % k === 0) { skipped += i; continue; } ans += i; }
      return {
        p: { code }, text: text(code), answer: String(ans),
        distractors: [ans + skipped, skipped, ans - (n % k ? n : 0), ans + n].map(String),
        fallback: near(ans, 3),
        explanation: `The loop adds 1 to ${n} but skips multiples of ${k}. The full sum is ${ans + skipped}; the skipped multiples add up to ${skipped}, so the result is ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'pc-loop-filter', companyTier: 'A',
    generate(r) {
      const n = r.int(10, 30), k = r.int(2, 6), rem = r.int(0, k - 1), op = r.pick(['count', 'sum']);
      const body = op === 'count' ? `${ind(2)}total = total + 1` : `${ind(2)}total = total + i`;
      const code = [`Integer total = 0`, `for (i = 1 to ${n})`, `${ind(1)}if (i mod ${k} == ${rem})`, body, `end for`, `Print total`].join('\n');
      let ans = 0, ans0 = 0; for (let i = 1; i <= n; i++) if (i % k === rem) ans += op === 'count' ? 1 : i;
      for (let i = 0; i < n; i++) if (i % k === rem) ans0 += op === 'count' ? 1 : i;
      return {
        p: { code }, text: text(code), answer: String(ans),
        distractors: [ans0, op === 'count' ? Math.floor(n / k) : ans + k, ans + (op === 'count' ? 1 : n), Math.max(0, ans - 1)].map(String),
        fallback: near(ans, 2),
        explanation: `Only values of i from 1 to ${n} that leave remainder ${rem} when divided by ${k} are ${op === 'count' ? 'counted' : 'added'}, giving ${ans}. Note the loop starts at 1 and includes ${n}.`,
      };
    },
    check,
  },
  {
    id: 'pc-nested-count', companyTier: 'A',
    generate(r) {
      const n = r.int(3, 8);
      const variants = {
        upper: { inner: `for (j = i to ${n})`, count: (n * (n + 1)) / 2 },
        lower: { inner: `for (j = 1 to i)`, count: (n * (n + 1)) / 2 },
        strict: { inner: `for (j = i + 1 to ${n})`, count: (n * (n - 1)) / 2 },
        full: { inner: `for (j = 1 to ${n})`, count: n * n },
      };
      const v = r.pick(Object.keys(variants));
      const code = [`Integer count = 0`, `for (i = 1 to ${n})`, `${ind(1)}${variants[v].inner}`, `${ind(2)}count = count + 1`, `${ind(1)}end for`, `end for`, `Print count`].join('\n');
      const ans = variants[v].count;
      return {
        p: { code }, text: text(code), answer: String(ans),
        distractors: Object.values(variants).map((x) => x.count).concat([n * (n + 1)]).map(String),
        fallback: near(ans, 1),
        explanation: `Count how many times the inner loop runs for each i and add them up. Here that gives ${ans}. Check whether the inner loop starts at i, i + 1 or 1: that's where the answer changes.`,
      };
    },
    check,
  },
  {
    id: 'pc-recursion-step', companyTier: 'B',
    generate(r) {
      const op = r.pick(['*', '+']), k = r.int(1, 3), n = op === '*' ? r.int(5, 9) : r.int(6, 20);
      const base = op === '*' ? 1 : 0;
      const code = [`Function f(Integer n)`, `${ind(1)}if (n <= ${op === '*' ? 1 : 0})`, `${ind(2)}return ${base}`, `${ind(1)}return n ${op} f(n - ${k})`, `End Function`, ``, `Print f(${n})`].join('\n');
      const f = (x) => (x <= (op === '*' ? 1 : 0) ? base : (op === '*' ? x * f(x - k) : x + f(x - k)));
      const g = (x) => (x <= (op === '*' ? 1 : 0) ? base : (op === '*' ? x * g(x - 1) : x + g(x - 1)));
      const ans = f(n);
      return {
        p: { code }, text: text(code), answer: String(ans),
        distractors: [g(n), f(n - k), op === '*' ? ans / n : ans - n, f(n + k)].map(String),
        fallback: near(ans, op === '*' ? 10 : 2),
        explanation: `Trace the calls: f(${n}) = ${n} ${op} f(${n - k}), and so on, stepping down by ${k} until n ≤ ${op === '*' ? 1 : 0}, which returns ${base}. The result is ${ans}.${k > 1 ? ' It steps down by ' + k + ', not 1, so this is not a plain factorial or sum.' : ''}`,
      };
    },
    check,
  },
  {
    id: 'pc-recursion-fib', companyTier: 'B',
    generate(r) {
      const n = r.int(5, 11), baseN = r.next() < 0.5;
      const code = [`Function f(Integer n)`, `${ind(1)}if (n <= 1)`, `${ind(2)}return ${baseN ? 'n' : '1'}`, `${ind(1)}return f(n - 1) + f(n - 2)`, `End Function`, ``, `Print f(${n})`].join('\n');
      const fib = (x, b) => (x <= 1 ? (b ? x : 1) : fib(x - 1, b) + fib(x - 2, b));
      const ans = fib(n, baseN);
      return {
        p: { code }, text: text(code), answer: String(ans),
        distractors: [fib(n, !baseN), fib(n - 1, baseN), fib(n + 1, baseN), ans + 1].map(String),
        fallback: near(ans, 2),
        explanation: `This is a Fibonacci-style recursion with f(0) = ${baseN ? 0 : 1} and f(1) = 1. Build up from the bottom: ${Array.from({ length: n + 1 }, (_, i) => fib(i, baseN)).join(', ')}, so f(${n}) = ${ans}. The base case decides which version of the sequence you get.`,
      };
    },
    check,
  },
  {
    id: 'pc-bitwise', companyTier: 'B',
    generate(r) {
      const x = r.int(5, 63), y = r.int(5, 63), k = r.int(1, 3);
      const exprs = {
        'x & y': x & y, 'x | y': x | y, 'x ^ y': x ^ y, '(x & y) + (x | y)': (x & y) + (x | y),
        '(x | y) - (x & y)': (x | y) - (x & y), [`x << ${k}`]: x << k, [`y >> ${k}`]: y >> k, '(x ^ y) & y': (x ^ y) & y,
      };
      const e = r.pick(Object.keys(exprs));
      const code = [`Integer x = ${x}, y = ${y}`, `Print ${e}`].join('\n');
      const ans = exprs[e];
      const b = (v) => v.toString(2);
      return {
        p: { code }, text: text(code, '& is bitwise AND, | is OR, ^ is XOR, << and >> are shifts'), answer: String(ans),
        distractors: Object.values(exprs).map(String),
        fallback: near(ans, 1),
        explanation: `In binary, x = ${b(x)} and y = ${b(y)}. Work the expression bit by bit: ${e} = ${ans} (${b(ans)} in binary).`,
      };
    },
    check,
  },
  {
    id: 'pc-digits', companyTier: 'A',
    generate(r) {
      const num = r.int(102, 98765), op = r.pick(['sum', 'reverse', 'count', 'evensum']);
      const lines = {
        sum: [`Integer n = ${num}, s = 0`, `while (n > 0)`, `${ind(1)}s = s + n mod 10`, `${ind(1)}n = n / 10`, `end while`, `Print s`],
        reverse: [`Integer n = ${num}, s = 0`, `while (n > 0)`, `${ind(1)}s = s * 10 + n mod 10`, `${ind(1)}n = n / 10`, `end while`, `Print s`],
        count: [`Integer n = ${num}, s = 0`, `while (n > 0)`, `${ind(1)}s = s + 1`, `${ind(1)}n = n / 10`, `end while`, `Print s`],
        evensum: [`Integer n = ${num}, s = 0`, `while (n > 0)`, `${ind(1)}if ((n mod 10) mod 2 == 0)`, `${ind(2)}s = s + n mod 10`, `${ind(1)}n = n / 10`, `end while`, `Print s`],
      }[op];
      const digits = String(num).split('').map(Number);
      const results = {
        sum: digits.reduce((a, d) => a + d, 0), reverse: Number([...digits].reverse().join('')), count: digits.length,
        evensum: digits.filter((d) => d % 2 === 0).reduce((a, d) => a + d, 0),
      };
      const ans = results[op];
      return {
        p: { code: lines.join('\n') }, text: text(lines.join('\n'), '/ is integer division'), answer: String(ans),
        distractors: [results.sum, results.reverse, results.count, num, results.evensum].map(String),
        fallback: near(ans, 1),
        explanation: `n mod 10 takes the last digit and n / 10 drops it, so the loop visits the digits ${[...digits].reverse().join(', ')} (right to left). The result is ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'pc-assign-chain', companyTier: 'A',
    generate(r) {
      const init = { a: r.int(1, 9), b: r.int(1, 9), c: r.int(1, 9) };
      const ops = [
        ['a', 'a + b'], ['b', 'a - b'], ['a', 'a - b'], ['c', 'a * 2 - c'], ['b', 'b + c'], ['a', 'c mod 4 + b'],
        ['c', 'c + a / 2'], ['b', 'b * c'], ['a', 'a + c - b'], ['c', 'b mod 3'],
      ];
      const chosen = r.shuffle(ops).slice(0, r.int(3, 4));
      const code = [`Integer a = ${init.a}, b = ${init.b}, c = ${init.c}`, ...chosen.map(([v, e]) => `${v} = ${e}`), 'Print a, b, c'].join('\n');
      const run = (stmts) => {
        const s = { ...init };
        for (const [v, e] of stmts) {
          // direct evaluation of the small expression set above
          const val = {
            'a + b': s.a + s.b, 'a - b': s.a - s.b, 'a * 2 - c': s.a * 2 - s.c, 'b + c': s.b + s.c, 'c mod 4 + b': (s.c % 4) + s.b,
            'c + a / 2': s.c + Math.trunc(s.a / 2), 'b * c': s.b * s.c, 'a + c - b': s.a + s.c - s.b, 'b mod 3': s.b % 3,
          }[e];
          s[v] = val;
        }
        return `${s.a} ${s.b} ${s.c}`;
      };
      const ans = run(chosen);
      const [A, B, C] = ans.split(' ');
      return {
        p: { code }, text: text(code, '/ is integer division'), answer: ans,
        distractors: [run(chosen.slice(0, -1)), `${B} ${A} ${C}`, `${A} ${B} ${Number(C) + 1}`, `${init.a} ${init.b} ${init.c}`],
        fallback: (i) => `${A} ${Number(B) + i} ${C}`,
        explanation: `Track all three variables line by line; each line uses the values left by the line before it. The final values are a = ${A}, b = ${B}, c = ${C}.`,
      };
    },
    check,
  },
  {
    id: 'pc-array-pass', companyTier: 'B',
    generate(r) {
      const arr = Array.from({ length: r.int(5, 6) }, () => r.int(1, 20));
      const n = arr.length, op = r.pick(['bubble', 'rises', 'maxidx']);
      let code, ans, wrong;
      if (op === 'bubble') {
        const idx = r.int(1, n - 1);
        code = [`Integer arr[] = {${arr.join(', ')}}`, `for (i = 0 to ${n - 2})`, `${ind(1)}if (arr[i] > arr[i + 1])`, `${ind(2)}swap(arr[i], arr[i + 1])`, `end for`, `Print arr[${idx}]`];
        const a = [...arr]; for (let i = 0; i <= n - 2; i++) if (a[i] > a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]];
        const sorted = [...arr].sort((x, y) => x - y);
        ans = a[idx]; wrong = [arr[idx], sorted[idx], a[idx - 1], Math.max(...arr)];
      } else if (op === 'rises') {
        code = [`Integer arr[] = {${arr.join(', ')}}`, `Integer count = 0`, `for (i = 1 to ${n - 1})`, `${ind(1)}if (arr[i] > arr[i - 1])`, `${ind(2)}count = count + 1`, `end for`, `Print count`];
        ans = 0; let ge = 0; for (let i = 1; i < n; i++) { if (arr[i] > arr[i - 1]) ans++; if (arr[i] >= arr[i - 1]) ge++; }
        wrong = [ge, ans + 1, n - 1 - ans, Math.max(0, ans - 1)];
      } else {
        code = [`Integer arr[] = {${arr.join(', ')}}`, `Integer best = 0`, `for (i = 1 to ${n - 1})`, `${ind(1)}if (arr[i] > arr[best])`, `${ind(2)}best = i`, `end for`, `Print best`];
        ans = 0; for (let i = 1; i < n; i++) if (arr[i] > arr[ans]) ans = i;
        let last = 0; for (let i = 1; i < n; i++) if (arr[i] >= arr[last]) last = i;
        wrong = [Math.max(...arr), last, ans + 1, arr.indexOf(Math.min(...arr))];
      }
      return {
        p: { code: code.join('\n') }, text: text(code.join('\n'), 'arrays start at index 0'), answer: String(ans),
        distractors: wrong.map(String),
        fallback: near(ans, 1),
        explanation: op === 'bubble'
          ? `One pass of bubble sort compares neighbours and swaps when the left one is bigger. After the pass the array is not fully sorted; trace it carefully to find index ${code[code.length - 1].match(/\[(\d+)\]/)[1]}, which holds ${ans}.`
          : op === 'rises'
            ? `Count the positions where an element is strictly greater than the one before it: ${ans}. Equal neighbours don't count, because the condition is >, not >=.`
            : `best holds the index of the largest value seen so far. Because the test is > rather than >=, a later equal value doesn't replace it. The answer is the index ${ans}, not the value.`,
      };
    },
    check,
  },
  {
    id: 'pc-gcd-loop', companyTier: 'B',
    generate(r) {
      const g = r.int(2, 15), a = g * r.int(2, 15), b = g * r.int(2, 15);
      if (a === b) return this.generate(r);
      const code = [`Integer a = ${a}, b = ${b}, t = 0`, `while (b != 0)`, `${ind(1)}t = b`, `${ind(1)}b = a mod b`, `${ind(1)}a = t`, `end while`, `Print a`].join('\n');
      const G = gcd(a, b), L = (a * b) / G;
      return {
        p: { code }, text: text(code), answer: String(G),
        distractors: [L, a % b, b, Math.min(a, b)].map(String),
        fallback: near(G, 1),
        explanation: `This is Euclid's algorithm: it keeps replacing (a, b) with (b, a mod b) until b is 0. What remains in a is the HCF of ${a} and ${b}, which is ${G}.`,
      };
    },
    check,
  },
  {
    id: 'pc-collatz', companyTier: 'B',
    generate(r) {
      const start = r.int(5, 40);
      const code = [`Integer x = ${start}, steps = 0`, `while (x != 1)`, `${ind(1)}if (x mod 2 == 0)`, `${ind(2)}x = x / 2`, `${ind(1)}else`, `${ind(2)}x = 3 * x + 1`, `${ind(1)}steps = steps + 1`, `end while`, `Print steps`].join('\n');
      let x = start, steps = 0; const path = [x];
      while (x !== 1) { x = x % 2 === 0 ? x / 2 : 3 * x + 1; steps++; path.push(x); }
      return {
        p: { code }, text: text(code), answer: String(steps),
        distractors: [steps + 1, steps - 1, path.length + 1, Math.max(...path)].map(String),
        fallback: near(steps, 2),
        explanation: `Follow x: ${path.length <= 14 ? path.join(' → ') : `${path.slice(0, 6).join(' → ')} → … → 1`}. That is ${steps} steps; the count goes up once per change, so don't count the starting value.`,
      };
    },
    check,
  },
  {
    id: 'pc-break', companyTier: 'A',
    generate(r) {
      const n = r.int(20, 400), op = r.pick(['square', 'triangle']);
      const cond = op === 'square' ? `i * i > ${n}` : `i * (i + 1) / 2 >= ${n}`;
      const code = [`Integer found = 0`, `for (i = 1 to 100)`, `${ind(1)}if (${cond})`, `${ind(2)}found = i`, `${ind(2)}break`, `end for`, `Print found`].join('\n');
      let ans = 0; for (let i = 1; i <= 100; i++) { if (op === 'square' ? i * i > n : (i * (i + 1)) / 2 >= n) { ans = i; break; } }
      return {
        p: { code }, text: text(code, '/ is integer division'), answer: String(ans),
        distractors: [ans - 1, ans + 1, op === 'square' ? Math.floor(Math.sqrt(n)) : Math.round(Math.sqrt(2 * n)), 100].map(String),
        fallback: near(ans, 2),
        explanation: `The loop stops at the first i where ${cond} is true; break leaves the loop immediately. That first i is ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'pc-halving', companyTier: 'A',
    generate(r) {
      const n = r.int(10, 2000);
      const code = [`Integer n = ${n}, count = 0`, `while (n > 1)`, `${ind(1)}n = n / 2`, `${ind(1)}count = count + 1`, `end while`, `Print count`].join('\n');
      let m = n, c = 0; while (m > 1) { m = Math.trunc(m / 2); c++; }
      return {
        p: { code }, text: text(code, '/ is integer division'), answer: String(c),
        distractors: [c + 1, c - 1, Math.ceil(Math.log2(n)), Math.round(n / 2)].map(String),
        fallback: near(c, 2),
        explanation: `Each pass halves n (rounding down) until it reaches 1. Starting from ${n}, that takes ${c} halvings, which is ⌊log₂ ${n}⌋ = ${c}.`,
      };
    },
    check,
  },
  {
    id: 'pc-int-division', companyTier: 'A',
    generate(r) {
      const a = r.int(20, 200), b = r.int(3, 12), c = r.int(2, 9);
      const forms = {
        '(a / b) * b + a mod b': Math.trunc(a / b) * b + (a % b),
        '(a / b) * b': Math.trunc(a / b) * b,
        'a mod b * c + a / c': (a % b) * c + Math.trunc(a / c),
        '(a + b) / c - a mod c': Math.trunc((a + b) / c) - (a % c),
      };
      const f = r.pick(Object.keys(forms));
      const code = [`Integer a = ${a}, b = ${b}, c = ${c}`, `Print ${f}`].join('\n');
      const ans = forms[f];
      const realDiv = { '(a / b) * b + a mod b': a + (a % b), '(a / b) * b': a, 'a mod b * c + a / c': (a % b) * c + Math.round(a / c), '(a + b) / c - a mod c': Math.round((a + b) / c) - (a % c) }[f];
      return {
        p: { code }, text: text(code, '/ is integer division, mod is remainder'), answer: String(ans),
        distractors: [realDiv, ans + 1, ans - b, ...Object.values(forms)].map(String),
        fallback: near(ans, 3),
        explanation: `With integer division, ${a} / ${b} = ${Math.trunc(a / b)} and ${a} mod ${b} = ${a % b}. mod and / bind tighter than + and −, so evaluate them first. The result is ${ans}.`,
      };
    },
    check,
  },
];

module.exports = templates.map((t) => ({ ...t, module: 'cs_fundamentals', topic: 'Pseudocode', companyTags: TAGS }));
