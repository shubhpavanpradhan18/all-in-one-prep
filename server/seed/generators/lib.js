// Shared helpers for question generators.
//
// A generator template turns random parameters into a question. Each one has
// two separate pieces of logic so they can catch each other's mistakes:
//   generate(r) builds the question text and the answer (often by choosing
//               the answer first and working backwards to "nice" numbers)
//   check(p)    recomputes the answer forwards from the parameters alone
// seed/verify.js requires the two to agree for every generated variant.

// Small seeded random number generator (mulberry32). A fixed seed means the
// same questions are generated on every run, so re-seeding is idempotent.
function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const a2 = [...arr];
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}

// Turn a string into a numeric seed (so each template gets its own stream).
function hashSeed(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const lcm = (a, b) => (a / gcd(a, b)) * b;

// Numbers without floating-point noise: 7.199999 -> "7.2", 5.0 -> "5".
function fmt(n, dp = 2) {
  const r = Math.round(n * 10 ** dp) / 10 ** dp;
  return String(Object.is(r, -0) ? 0 : r);
}
const isNice = (n, dp = 2) => Math.abs(n * 10 ** dp - Math.round(n * 10 ** dp)) < 1e-9;
const rupees = (n) => `₹${Number(fmt(n)).toLocaleString('en-IN')}`;

function frac(num, den) {
  const g = gcd(num, den);
  const n = num / g, d = den / g;
  return d === 1 ? String(n) : `${n}/${d}`;
}

function nCr(n, r) {
  if (r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
  return Math.round(res);
}
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

// Builds exactly 4 distinct options: the answer plus 3 wrong ones. Wrong
// options should come from real mistakes (adding percentages instead of
// multiplying, off-by-one loops). If there aren't enough distinct ones,
// `fallback(i)` supplies more (usually nearby values).
function buildOptions(r, answer, distractors, fallback) {
  const correct = String(answer);
  const wrong = [];
  for (const d of distractors) {
    const s = String(d);
    if (s !== correct && !wrong.includes(s) && s !== 'NaN' && s !== 'undefined') wrong.push(s);
    if (wrong.length === 3) break;
  }
  for (let i = 1; wrong.length < 3 && i < 50; i++) {
    const s = String(fallback(i));
    if (s !== correct && !wrong.includes(s)) wrong.push(s);
  }
  return r.shuffle([correct, ...wrong]);
}

// Numeric neighbours as a fallback for buildOptions.
const near = (value, step = 1, unit = '') => (i) => `${fmt(value + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step)}${unit}`;

module.exports = { makeRng, hashSeed, gcd, lcm, fmt, isNice, rupees, frac, nCr, fact, buildOptions, near };
