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
  };
}

// Company tags by tier, matching the researched patterns.
const SERVICE = ['TCS', 'Wipro', 'Cognizant', 'Accenture', 'Capgemini'];
const MID = ['TCS', 'Infosys', 'Accenture', 'Capgemini'];
const PRODUCT = ['Amazon'];

module.exports = { problem, lines, nums, rand, randArray, randWord, SERVICE, MID, PRODUCT };
