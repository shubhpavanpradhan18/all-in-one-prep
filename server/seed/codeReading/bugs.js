// "Find the bug" and "Fix the bug": a short function with a stated purpose
// and exactly one wrong line.
//
// Each family marks one line with versions: the bug, the fix and three
// wrong fixes. check() renders every version to JavaScript, runs it on
// fixed and random tests, and confirms that the bug really fails, the fix
// really passes, and (for "fix" questions) that exactly one option passes.
// crossCheck.js runs the same versions in all four real languages.

const { LANGS, LANG_NAMES, renderFunction, jsFunction, numbered, markedLine, variants } = require('./ir');

const TAGS = ['Amazon', 'TCS', 'Infosys', 'Capgemini'];
const raw = (python, java, cpp, js) => ['raw', { python, java, cpp: cpp || java, js: js || java }];

// Small fixed-seed random numbers, so checks are repeatable.
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
const ri = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const randArr = (rnd, lo, hi, n) => Array.from({ length: n ?? ri(rnd, 1, 8) }, () => ri(rnd, lo, hi));
const randWord = (rnd, abc, n) => Array.from({ length: n ?? ri(rnd, 1, 6) }, () => abc[ri(rnd, 0, abc.length - 1)]).join('');

const same = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? a === b : String(a) === String(b));

const families = [
  {
    key: 'sum', purpose: 'return the sum of all the numbers in the list', fixable: true,
    fn: (B = [['inc', 'total', 'nums[i]']]) => ({ name: 'sum_list', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'total', 'int', '0'],
      variants({ bug: ['for', 'i', '1', 'alen(nums)', {}, B], fix: ['for', 'i', '0', 'alen(nums)', {}, B], w1: ['for', 'i', '0', 'alen(nums) - 1', {}, B], w2: ['for', 'i', '2', 'alen(nums)', {}, B], w3: ['for', 'i', '1', 'alen(nums) - 1', {}, B] }, 'bug'),
      ['ret', 'total'],
    ] }),
    ref: (a) => a.reduce((s, v) => s + v, 0),
    tests: (rnd) => [[[5]], [[1, 2, 3]], [[-4, 7]], ...Array.from({ length: 30 }, () => [randArr(rnd, -9, 9)])],
    why: 'The loop starts at index 1, so the first element is never added. It must start at index 0.',
  },
  {
    key: 'largest', purpose: 'return the largest number in the list (the list is never empty)', fixable: true,
    fn: () => ({ name: 'largest', params: [['nums', 'int[]']], ret: 'int', body: [
      variants({ bug: ['let', 'best', 'int', '0'], fix: ['let', 'best', 'int', 'nums[0]'], w1: ['let', 'best', 'int', '1'], w2: ['let', 'best', 'int', '-1'], w3: ['let', 'best', 'int', 'alen(nums)'] }, 'bug'),
      ['each', 'x', 'int', 'nums', [['if', 'x > best', [['set', 'best', 'x']]]]],
      ['ret', 'best'],
    ] }),
    ref: (a) => Math.max(...a),
    tests: (rnd) => [[[-3, -8, -1]], [[4]], [[-5]], ...Array.from({ length: 30 }, () => [randArr(rnd, -20, 9)])],
    why: 'Starting from 0 fails when every number is negative: the answer would be 0, which is not in the list. Start from the first element instead.',
  },
  {
    key: 'palindrome', purpose: 'return whether the word reads the same forwards and backwards', fixable: true,
    fn: () => ({ name: 'is_palindrome', params: [['s', 'str']], ret: 'bool', body: [
      ['let', 'i', 'int', '0'], ['let', 'j', 'int', 'slen(s) - 1'],
      ['while', 'i < j', [
        ['if', 'ch(s, i) != ch(s, j)', [['ret', 'false']]],
        variants({ bug: ['ret', 'true'], fix: raw('i, j = i + 1, j - 1', 'i++; j--;'), w1: raw('i += 1', 'i++;'), w2: raw('j -= 1', 'j--;'), w3: ['break'] }, 'bug'),
      ]],
      ['ret', 'true'],
    ] }),
    ref: (s) => s === [...s].reverse().join(''),
    tests: (rnd) => [['abca'], ['racecar'], ['a'], ['abba'], ['abcba'], ['abcab'], ...Array.from({ length: 30 }, () => [randWord(rnd, 'ab')])],
    why: 'It returns true straight after comparing only the first and last characters. Instead, both pointers must move inwards so the loop checks every pair.',
  },
  {
    key: 'vowels', purpose: 'return how many vowels (a, e, i, o, u) the word contains', fixable: false,
    fn: () => ({ name: 'count_vowels', params: [['s', 'str']], ret: 'int', body: [
      ['let', 'count', 'int', '0'],
      ['each', 'c', 'char', 's', [
        variants({ bug: ['set', 'count', '0'], fix: null }, 'bug'),
        ['if', "c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u'", [['inc', 'count', '1']]],
      ]],
      ['ret', 'count'],
    ] }),
    ref: (s) => [...s].filter((c) => 'aeiou'.includes(c)).length,
    tests: (rnd) => [['education'], ['rhythm'], ['aeiou'], ...Array.from({ length: 30 }, () => [randWord(rnd, 'aebcdo')])],
    why: 'The count is reset to 0 for every character, so only the last character can ever be counted. The reset inside the loop must be removed.',
  },
  {
    key: 'bsearch', purpose: 'return the index of target in the sorted list of distinct numbers, or -1 if it is not there', fixable: false,
    fn: () => ({ name: 'find_index', params: [['nums', 'int[]'], ['target', 'int']], ret: 'int', body: [
      ['let', 'low', 'int', '0'], ['let', 'high', 'int', 'alen(nums) - 1'],
      variants({ bug: ['while', 'low < high', 'BODY'], fix: ['while', 'low <= high', 'BODY'] }, 'bug'),
      ['ret', '-1'],
    ] }),
    ref: (a, t) => a.indexOf(t),
    tests: (rnd) => [[[7], 7], [[1, 3, 5], 5], [[2, 4, 6, 8], 2], ...Array.from({ length: 40 }, () => { const a = [...new Set(randArr(rnd, 0, 30))].sort((x, y) => x - y); return [a, ri(rnd, 0, 30)]; })],
    why: 'With "low < high" the loop stops as soon as one element is left, without checking it, so a target at that last position is reported as missing. The condition must be "low <= high".',
  },
  {
    key: 'factorial', purpose: 'return n! (n factorial) for n ≥ 0', fixable: true, findable: false,
    fn: () => ({ name: 'factorial', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n == 0', [variants({ bug: ['ret', '0'], fix: ['ret', '1'], w1: ['ret', 'n'], w2: ['ret', '2'], w3: ['ret', '-1'] }, 'bug')]],
      ['ret', 'n * fn(factorial, n - 1)'],
    ] }),
    ref: (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; },
    tests: () => [[0], [1], [2], [3], [5], [7], [10]],
    why: 'The base case returns 0, and every result is multiplied by it, so the function always returns 0. 0! is 1.',
  },
  {
    key: 'prime', purpose: 'return whether n is a prime number', fixable: true,
    fn: (B = [['if', 'n % d == 0', [['ret', 'false']]]]) => ({ name: 'is_prime', params: [['n', 'int']], ret: 'bool', body: [
      ['if', 'n < 2', [['ret', 'false']]],
      variants({ bug: ['for', 'd', '2', 'n', { incl: true }, B], fix: ['for', 'd', '2', 'n', {}, B], w1: ['for', 'd', '3', 'n', {}, B], w2: ['for', 'd', '1', 'n', {}, B], w3: ['for', 'd', '2', 'idiv(n, 2)', {}, B] }, 'bug'),
      ['ret', 'true'],
    ] }),
    ref: (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; },
    tests: () => Array.from({ length: 40 }, (_, i) => [i]),
    why: 'The loop goes up to and including n itself, and n always divides n, so every number is reported as not prime. The divisor must stay below n.',
  },
  {
    key: 'reverse', purpose: 'return the word reversed', fixable: true,
    fn: (B = [['inc', 'out', 'ch(s, i)']]) => ({ name: 'reverse_word', params: [['s', 'str']], ret: 'str', body: [
      ['let', 'out', 'str', '""'],
      variants({ bug: ['for', 'i', 'slen(s) - 1', '0', { step: -1 }, B], fix: ['for', 'i', 'slen(s) - 1', '0', { step: -1, incl: true }, B], w1: ['for', 'i', 'slen(s) - 2', '0', { step: -1, incl: true }, B], w2: ['for', 'i', 'slen(s) - 1', '1', { step: -1 }, B], w3: ['for', 'i', 'slen(s) - 1', '0', { step: -2, incl: true }, B] }, 'bug'),
      ['ret', 'out'],
    ] }),
    ref: (s) => [...s].reverse().join(''),
    tests: (rnd) => [['a'], ['ab'], ['code'], ...Array.from({ length: 30 }, () => [randWord(rnd, 'abcdxyz')])],
    why: 'The loop stops before index 0, so the first character is never added. It must run down to and including index 0.',
  },
  {
    key: 'pairs', purpose: 'return how many pairs of positions i < j have nums[i] + nums[j] == k', fixable: true,
    fn: (B = [['if', 'nums[i] + nums[j] == k', [['inc', 'count', '1']]]]) => ({ name: 'count_pairs', params: [['nums', 'int[]'], ['k', 'int']], ret: 'int', body: [
      ['let', 'count', 'int', '0'],
      ['for', 'i', '0', 'alen(nums)', {}, [
        variants({ bug: ['for', 'j', '0', 'alen(nums)', {}, B], fix: ['for', 'j', 'i + 1', 'alen(nums)', {}, B], w1: ['for', 'j', 'i', 'alen(nums)', {}, B], w2: ['for', 'j', '1', 'alen(nums)', {}, B], w3: ['for', 'j', 'i + 2', 'alen(nums)', {}, B] }, 'bug'),
      ]],
      ['ret', 'count'],
    ] }),
    ref: (a, k) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === k) c++; return c; },
    tests: (rnd) => [[[1, 2, 3, 4], 5], [[3, 3], 6], [[2], 4], ...Array.from({ length: 30 }, () => [randArr(rnd, 0, 6), ri(rnd, 0, 10)])],
    why: 'The inner loop starts at 0, so each pair is counted twice (as i, j and j, i) and an element can pair with itself. It must start at i + 1.',
  },
  {
    key: 'gcd', purpose: 'return the greatest common divisor of two positive numbers', fixable: true, findable: false,
    fn: () => ({ name: 'gcd', params: [['a', 'int'], ['b', 'int']], ret: 'int', body: [
      ['if', 'b == 0', [variants({ bug: ['ret', 'b'], fix: ['ret', 'a'], w1: ['ret', '1'], w2: ['ret', 'b + 1'], w3: ['ret', 'a - 1'] }, 'bug')]],
      ['ret', 'fn(gcd, b, a % b)'],
    ] }),
    ref: (a, b) => { while (b) [a, b] = [b, a % b]; return a; },
    tests: (rnd) => [[12, 18], [7, 5], [9, 9], ...Array.from({ length: 30 }, () => [ri(rnd, 1, 60), ri(rnd, 1, 60)])],
    why: 'When b reaches 0, the answer is a. Returning b returns 0 every time.',
  },
  {
    key: 'second', purpose: 'return the second largest value in a list of at least two distinct numbers', fixable: true,
    fn: () => ({ name: 'second_largest', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'first', 'int', 'NEG_INF'], ['let', 'second', 'int', 'NEG_INF'],
      ['each', 'x', 'int', 'nums', [
        ['if', 'x > first', [variants({ bug: ['set', 'first', 'x'], fix: raw('second, first = first, x', 'second = first; first = x;'), w1: ['set', 'second', 'x'], w2: raw('first, second = x, x', 'first = x; second = x;'), w3: ['set', 'second', 'first'] }, 'bug')],
          [['if', 'x > second', [['set', 'second', 'x']]]]],
      ]],
      ['ret', 'second'],
    ] }),
    ref: (a) => [...new Set(a)].sort((x, y) => y - x)[1],
    tests: (rnd) => [[[1, 2]], [[5, 3, 9, 7]], [[9, 8]], ...Array.from({ length: 30 }, () => { let a; do { a = [...new Set(randArr(rnd, -9, 20, ri(rnd, 2, 7)))]; } while (a.length < 2); return [a]; })],
    why: 'When a new largest value arrives, the old largest must move down to second place. This line only updates first, so the previous maximum is lost.',
  },
  {
    key: 'unique', purpose: 'return how many distinct values a sorted list contains', fixable: true,
    fn: (B = [['inc', 'count', '1']]) => ({ name: 'count_unique', params: [['nums', 'int[]']], ret: 'int', body: [
      ['if', 'alen(nums) == 0', [['ret', '0']]],
      ['let', 'count', 'int', '1'],
      ['for', 'i', '1', 'alen(nums)', {}, [
        variants({ bug: ['if', 'nums[i] == nums[i - 1]', B], fix: ['if', 'nums[i] != nums[i - 1]', B], w1: ['if', 'nums[i] >= nums[i - 1]', B], w2: ['if', 'nums[i] != nums[0]', B], w3: ['if', 'nums[i] > nums[i - 1] + 1', B] }, 'bug'),
      ]],
      ['ret', 'count'],
    ] }),
    ref: (a) => new Set(a).size,
    tests: (rnd) => [[[]], [[4]], [[1, 1, 2, 3, 3]], [[1, 2, 3]], ...Array.from({ length: 30 }, () => [randArr(rnd, 0, 5).sort((x, y) => x - y)])],
    why: 'It counts places where a value equals the one before it (repeats), not places where a new value starts. The comparison must be "not equal".',
  },
];

// Binary search body is shared by both versions of its while line.
const BSEARCH_BODY = [
  ['let', 'mid', 'int', 'idiv(low + high, 2)'],
  ['if', 'nums[mid] == target', [['ret', 'mid']], [['if', 'nums[mid] < target', [['set', 'low', 'mid + 1']], [['set', 'high', 'mid - 1']]]]],
];
function buildFn(fam) {
  const f = fam.fn();
  if (fam.key === 'bsearch') for (const st of f.body) if (st.variants) for (const v of Object.values(st.variants)) if (v && v[2] === 'BODY') v[2] = BSEARCH_BODY;
  return f;
}

// Runs one version on every test. Returns the number of tests it fails.
function failures(fam, version) {
  const f = jsFunction(buildFn(fam), version);
  const tests = fam.tests(rng(fam.key.length * 7919));
  let bad = 0;
  for (const args of tests) {
    let got; try { got = f(...args.map((a) => (Array.isArray(a) ? [...a] : a))); } catch { got = 'error'; }
    if (!same(got, fam.ref(...args))) bad++;
  }
  return bad;
}

function lineOf(fam, lang, version) { return markedLine(renderFunction(buildFn(fam), lang, version), 'bug'); }

// Functions too short to offer three other plausible lines are "fix" only.
const FINDABLE = families.filter((f) => f.findable !== false);
const findTemplate = {
  id: 'code-find-bug', topic: 'Find the Bug', companyTier: 'B',
  count: FINDABLE.length * LANGS.length,
  generate(r, i) {
    const fam = FINDABLE[Math.floor(i / LANGS.length) % FINDABLE.length]; const lang = LANGS[i % LANGS.length];
    const lines = renderFunction(buildFn(fam), lang, 'bug');
    const bug = markedLine(lines, 'bug');
    const candidates = lines.map((l, k) => ({ number: k + 1, text: l.text.trim() }))
      .filter((l) => l.number !== 1 && l.number !== bug.number && !/^[{}]$|^} else|^else/.test(l.text) && l.text.length > 3);
    const others = r.shuffle(candidates).slice(0, 3).sort((x, y) => x.number - y.number);
    const opt = (l) => `Line ${l.number}: ${l.text}`;
    return {
      p: { key: fam.key, lang },
      text: `This ${LANG_NAMES[lang]} function should ${fam.purpose}, but it has exactly one bug. Which line is wrong?\n\n${numbered(lines)}`,
      answer: opt(bug),
      distractors: others.map(opt),
      explanation: fam.why,
    };
  },
  // The answer is right only if the bug version fails tests and the fix passes them all.
  check: ({ key, lang }) => {
    const fam = families.find((f) => f.key === key);
    if (failures(fam, 'bug') === 0 || failures(fam, 'fix') !== 0) return 'INVALID: bug does not fail or fix does not pass';
    const l = lineOf(fam, lang, 'bug'); return `Line ${l.number}: ${l.text}`;
  },
};

const FIXABLE = families.filter((f) => f.fixable);
const fixTemplate = {
  id: 'code-fix-bug', topic: 'Fix the Bug', companyTier: 'C',
  count: FIXABLE.length * LANGS.length,
  generate(r, i) {
    const fam = FIXABLE[Math.floor(i / LANGS.length) % FIXABLE.length]; const lang = LANGS[i % LANGS.length];
    const lines = renderFunction(buildFn(fam), lang, 'bug');
    const bug = markedLine(lines, 'bug');
    const opts = ['fix', 'w1', 'w2', 'w3'].map((v) => lineOf(fam, lang, v).text);
    return {
      p: { key: fam.key, lang },
      text: `This ${LANG_NAMES[lang]} function should ${fam.purpose}, but line ${bug.number} is wrong. Which replacement for line ${bug.number} fixes it?\n\n${numbered(lines)}`,
      answer: opts[0],
      distractors: opts.slice(1),
      explanation: `${fam.why} The other replacements still fail on some inputs.`,
    };
  },
  // Exactly one candidate must pass every test, and it must be the answer.
  check: ({ key, lang }) => {
    const fam = families.find((f) => f.key === key);
    const passing = ['fix', 'w1', 'w2', 'w3'].filter((v) => failures(fam, v) === 0);
    if (passing.length !== 1) return `INVALID: ${passing.length} candidates pass`;
    if (failures(fam, 'bug') === 0) return 'INVALID: bug passes';
    return lineOf(fam, lang, passing[0]).text;
  },
};

module.exports = [findTemplate, fixTemplate].map((t) => ({ ...t, companyTags: TAGS }));
module.exports.families = families;
module.exports.buildFn = buildFn;
