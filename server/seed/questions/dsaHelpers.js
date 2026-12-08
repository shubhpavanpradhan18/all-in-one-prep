// Shared helpers for writing DSA problems. Every problem uses stdin/stdout
// so automatic judging (Phase 2) can run the hidden tests. Each problem has:
//   solve(input)      reference solution, run against every test
//   tests             hand-written cases, including edge cases
//   brute/randomInput optional slow-but-obviously-correct solution, compared
//                     with solve() on random inputs by seed/verify.js

const TEMPLATE = `// Write your solution in any language you're comfortable with.
// Read the input exactly as described and print only the answer.
`;

function lines(input) { return input.trim().split('\n').map((l) => l.trim()); }
function nums(line) { return (line || '').trim().split(/\s+/).filter(Boolean).map(Number); }
function rand(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
function randArray(n, lo, hi) { return Array.from({ length: n }, () => rand(lo, hi)); }
function randWord(len, alphabet = 'abc') { return Array.from({ length: len }, () => alphabet[rand(0, alphabet.length - 1)]).join(''); }

function problem({ title, statement, inputFormat, outputFormat, constraints, exampleCount = 1, ...rest }) {
  const examples = rest.tests.slice(0, exampleCount).map((t, i) =>
    `Example${exampleCount > 1 ? ` ${i + 1}` : ''}\nInput:\n${t.input}\nOutput:\n${t.expectedOutput}`);
  return {
    ...rest,
    module: 'dsa',
    type: 'coding',
    codeTemplate: TEMPLATE,
    questionText: [
      title,
      statement,
      `Input format:\n${inputFormat}`,
      `Output format:\n${outputFormat}`,
      `Constraints:\n${constraints}`,
      ...examples,
    ].join('\n\n'),
    testCases: rest.tests,
    sampleCount: examples.length,
  };
}

// Small binary heap. less(a, b) is true when a should come out before b.
class Heap {
  constructor(less) { this.a = []; this.less = less; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x) {
    const a = this.a; a.push(x); let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (!this.less(a[i], a[p])) break; [a[i], a[p]] = [a[p], a[i]]; i = p; }
  }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < a.length && this.less(a[l], a[s])) s = l; if (r < a.length && this.less(a[r], a[s])) s = r; if (s === i) break; [a[i], a[s]] = [a[s], a[i]]; i = s; }
    }
    return top;
  }
}

// Company tags by tier, matching the researched patterns.
const SERVICE = ['TCS', 'Wipro', 'Cognizant', 'Accenture', 'Capgemini'];
const MID = ['TCS', 'Infosys', 'Accenture', 'Capgemini'];
const PRODUCT = ['Amazon'];

module.exports = { problem, lines, nums, rand, randArray, randWord, Heap, SERVICE, MID, PRODUCT };
