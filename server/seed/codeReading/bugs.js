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
    key: 'sum', tier: 'A', purpose: 'return the sum of all the numbers in the list', fixable: true,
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
    key: 'largest', tier: 'B', purpose: 'return the largest number in the list (the list is never empty)', fixable: true,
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
    key: 'palindrome', tier: 'C', purpose: 'return whether the word reads the same forwards and backwards', fixable: true,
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
    key: 'vowels', tier: 'B', purpose: 'return how many vowels (a, e, i, o, u) the word contains', fixable: false,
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
    key: 'bsearch', tier: 'C', purpose: 'return the index of target in the sorted list of distinct numbers, or -1 if it is not there', fixable: false,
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
    key: 'factorial', tier: 'A', purpose: 'return n! (n factorial) for n ≥ 0', fixable: true, findable: false,
    fn: () => ({ name: 'factorial', params: [['n', 'int']], ret: 'int', body: [
      ['if', 'n == 0', [variants({ bug: ['ret', '0'], fix: ['ret', '1'], w1: ['ret', 'n'], w2: ['ret', '2'], w3: ['ret', '-1'] }, 'bug')]],
      ['ret', 'n * fn(factorial, n - 1)'],
    ] }),
    ref: (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; },
    tests: () => [[0], [1], [2], [3], [5], [7], [10]],
    why: 'The base case returns 0, and every result is multiplied by it, so the function always returns 0. 0! is 1.',
  },
  {
    key: 'prime', tier: 'B', purpose: 'return whether n is a prime number', fixable: true,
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
    key: 'reverse', tier: 'A', purpose: 'return the word reversed', fixable: true,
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
    key: 'pairs', tier: 'B', purpose: 'return how many pairs of positions i < j have nums[i] + nums[j] == k', fixable: true,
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
    key: 'gcd', tier: 'A', purpose: 'return the greatest common divisor of two positive numbers', fixable: true, findable: false,
    fn: () => ({ name: 'gcd', params: [['a', 'int'], ['b', 'int']], ret: 'int', body: [
      ['if', 'b == 0', [variants({ bug: ['ret', 'b'], fix: ['ret', 'a'], w1: ['ret', '1'], w2: ['ret', 'b + 1'], w3: ['ret', 'a - 1'] }, 'bug')]],
      ['ret', 'fn(gcd, b, a % b)'],
    ] }),
    ref: (a, b) => { while (b) [a, b] = [b, a % b]; return a; },
    tests: (rnd) => [[12, 18], [7, 5], [9, 9], ...Array.from({ length: 30 }, () => [ri(rnd, 1, 60), ri(rnd, 1, 60)])],
    why: 'When b reaches 0, the answer is a. Returning b returns 0 every time.',
  },
  {
    key: 'second', tier: 'C', purpose: 'return the second largest value in a list of at least two distinct numbers', fixable: true,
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
    key: 'unique', tier: 'B', purpose: 'return how many distinct values a sorted list contains', fixable: true,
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

  // ---------------------------------------------------------- easy
  {
    key: 'evens', tier: 'A', purpose: 'return how many even numbers the list contains (all numbers are 0 or more)', fixable: true,
    fn: () => ({ name: 'count_even', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'count', 'int', '0'],
      ['each', 'x', 'int', 'nums', [variants({ bug: ['if', 'x % 2 == 1', [['inc', 'count', '1']]], fix: ['if', 'x % 2 == 0', [['inc', 'count', '1']]], w1: ['if', 'x % 2 != 1', [['inc', 'count', '2']]], w2: ['if', 'idiv(x, 2) == 0', [['inc', 'count', '1']]], w3: ['if', 'x % 2 >= 0', [['inc', 'count', '1']]] }, 'bug')]],
      ['ret', 'count'],
    ] }),
    ref: (a) => a.filter((v) => v % 2 === 0).length,
    tests: (rnd) => [[[2, 4, 6]], [[1, 3]], [[0]], ...Array.from({ length: 30 }, () => [randArr(rnd, 0, 20)])],
    why: 'x % 2 == 1 is true for odd numbers, so it counts odd numbers instead. An even number leaves remainder 0.',
  },
  {
    key: 'sum-to-n', tier: 'A', purpose: 'return 1 + 2 + … + n for n ≥ 1', fixable: true,
    fn: (B = [['inc', 'total', 'i']]) => ({ name: 'sum_to', params: [['n', 'int']], ret: 'int', body: [
      ['let', 'total', 'int', '0'],
      variants({ bug: ['for', 'i', '1', 'n', {}, B], fix: ['for', 'i', '1', 'n', { incl: true }, B], w1: ['for', 'i', '0', 'n', {}, B], w2: ['for', 'i', '2', 'n', { incl: true }, B], w3: ['for', 'i', '1', 'n - 1', { incl: true }, B] }, 'bug'),
      ['ret', 'total'],
    ] }),
    ref: (n) => (n * (n + 1)) / 2,
    tests: () => Array.from({ length: 30 }, (_, i) => [i + 1]),
    why: 'The loop stops before n, so n itself is never added. It must include n.',
  },
  {
    key: 'fib', tier: 'A', purpose: 'return the nth Fibonacci number, where fib(0) = 0 and fib(1) = 1', fixable: true,
    fn: (B = [['let', 't', 'int', 'a + b'], ['set', 'a', 'b'], ['set', 'b', 't']]) => ({ name: 'fib', params: [['n', 'int']], ret: 'int', body: [
      ['let', 'a', 'int', '0'], ['let', 'b', 'int', '1'],
      variants({ bug: ['for', 'i', '0', 'n', { incl: true }, B], fix: ['for', 'i', '0', 'n', {}, B], w1: ['for', 'i', '1', 'n', {}, B], w2: ['for', 'i', '0', 'n - 2', { incl: true }, B], w3: ['for', 'i', '2', 'n', { incl: true }, B] }, 'bug'),
      ['ret', 'a'],
    ] }),
    ref: (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; },
    tests: () => Array.from({ length: 25 }, (_, i) => [i]),
    why: 'The loop runs n + 1 times, one step too many, so it returns fib(n + 1). It must run exactly n times.',
  },
  {
    key: 'max3', tier: 'A', purpose: 'return the largest of three numbers', fixable: true,
    fn: () => ({ name: 'max_of_three', params: [['a', 'int'], ['b', 'int'], ['c', 'int']], ret: 'int', body: [
      ['if', 'a >= b && a >= c', [['ret', 'a']]],
      variants({ bug: ['if', 'b >= a', [['ret', 'b']]], fix: ['if', 'b >= c', [['ret', 'b']]], w1: ['if', 'b <= c', [['ret', 'b']]], w2: ['if', 'c >= b', [['ret', 'b']]], w3: ['if', 'b >= a && b <= c', [['ret', 'b']]] }, 'bug'),
      ['ret', 'c'],
    ] }),
    ref: (a, b, c) => Math.max(a, b, c),
    tests: (rnd) => [[1, 5, 9], [3, 3, 3], [2, 7, 4], ...Array.from({ length: 40 }, () => [ri(rnd, -5, 9), ri(rnd, -5, 9), ri(rnd, -5, 9)])],
    why: 'Once a is ruled out, the second check must compare b with c. Comparing b with a again returns b even when c is bigger.',
  },
  {
    key: 'reverse-num', tier: 'A', purpose: 'return n with its digits reversed (for example 123 → 321)', fixable: true,
    fn: () => ({ name: 'reverse_number', params: [['n', 'int']], ret: 'int', body: [
      ['let', 'rev', 'int', '0'],
      ['while', 'n > 0', [
        variants({ bug: ['set', 'rev', 'rev + n % 10'], fix: ['set', 'rev', 'rev * 10 + n % 10'], w1: ['set', 'rev', 'rev * 10 + idiv(n, 10)'], w2: ['set', 'rev', 'n % 10 * 10 + rev'], w3: ['set', 'rev', 'rev + n % 10 * 10'] }, 'bug'),
        ['set', 'n', 'idiv(n, 10)'],
      ]],
      ['ret', 'rev'],
    ] }),
    ref: (n) => Number(String(n).split('').reverse().join('')),
    tests: (rnd) => [[123], [7], [120], [9001], ...Array.from({ length: 30 }, () => [ri(rnd, 10, 99999)])],
    why: 'Each new digit must go after the digits already reversed, which means shifting rev one place left (× 10) first. Without that, the digits are just added up.',
  },
  {
    key: 'groups', tier: 'A', purpose: 'return how many groups of equal neighbouring characters the word has (for example "aabccc" has 3)', fixable: true,
    fn: () => ({ name: 'count_groups', params: [['s', 'str']], ret: 'int', body: [
      ['if', 'slen(s) == 0', [['ret', '0']]],
      variants({ bug: ['let', 'groups', 'int', '0'], fix: ['let', 'groups', 'int', '1'], w1: ['let', 'groups', 'int', 'slen(s)'], w2: ['let', 'groups', 'int', '2'], w3: ['let', 'groups', 'int', '-1'] }, 'bug'),
      ['for', 'i', '1', 'slen(s)', {}, [['if', 'ch(s, i) != ch(s, i - 1)', [['inc', 'groups', '1']]]]],
      ['ret', 'groups'],
    ] }),
    ref: (s) => (s.length ? 1 + [...s].filter((c, i) => i > 0 && c !== s[i - 1]).length : 0),
    tests: (rnd) => [[''], ['a'], ['aabccc'], ['abc'], ...Array.from({ length: 30 }, () => [randWord(rnd, 'ab')])],
    why: 'The loop counts only the places where a new group starts after the first one. The first group must be counted too, so start from 1.',
  },

  // ---------------------------------------------------------- medium
  {
    key: 'leap', tier: 'B', purpose: 'return whether year is a leap year (divisible by 4, except century years, which must be divisible by 400)', fixable: true, findable: false,
    fn: () => ({ name: 'is_leap', params: [['year', 'int']], ret: 'bool', body: [
      variants({ bug: ['ret', 'year % 4 == 0 && year % 100 == 0 || year % 400 == 0'], fix: ['ret', 'year % 4 == 0 && year % 100 != 0 || year % 400 == 0'], w1: ['ret', 'year % 4 == 0 || year % 100 != 0'], w2: ['ret', 'year % 4 == 0 && year % 400 == 0'], w3: ['ret', 'year % 100 != 0 || year % 400 == 0'] }, 'bug'),
    ] }),
    ref: (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0,
    tests: (rnd) => [[2024], [1900], [2000], [2023], [2100], [1600], ...Array.from({ length: 40 }, () => [ri(rnd, 1800, 2400)])],
    why: 'Most years divisible by 4 are leap years, but century years are not unless divisible by 400. The check must be year % 100 != 0.',
  },
  {
    key: 'linear-search', tier: 'B', purpose: 'return the index of target in the list, or -1 if it is not there', fixable: false,
    fn: () => ({ name: 'index_of', params: [['nums', 'int[]'], ['target', 'int']], ret: 'int', body: [
      ['for', 'i', '0', 'alen(nums)', {}, [
        ['if', 'nums[i] == target', [['ret', 'i']]],
        variants({ bug: ['ret', '-1'], fix: null }, 'bug'),
      ]],
      ['ret', '-1'],
    ] }),
    ref: (a, t) => a.indexOf(t),
    tests: (rnd) => [[[4, 8, 15], 15], [[3], 3], [[2, 9], 5], ...Array.from({ length: 30 }, () => { const a = randArr(rnd, 0, 9); return [a, ri(rnd, 0, 9)]; })],
    why: 'The return -1 inside the loop runs as soon as the first element does not match, so only index 0 is ever checked. Return -1 only after the loop has checked every element.',
  },
  {
    key: 'leaders', tier: 'B', purpose: 'return how many values are bigger than every value to their right', fixable: true,
    fn: () => ({ name: 'count_leaders', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'count', 'int', '0'],
      variants({ bug: ['let', 'best', 'int', '0'], fix: ['let', 'best', 'int', 'NEG_INF'], w1: ['let', 'best', 'int', 'nums[0]'], w2: ['let', 'best', 'int', '-1'], w3: ['let', 'best', 'int', 'POS_INF'] }, 'bug'),
      ['for', 'i', 'alen(nums) - 1', '0', { step: -1, incl: true }, [['if', 'nums[i] > best', [['inc', 'count', '1'], ['set', 'best', 'nums[i]']]]]],
      ['ret', 'count'],
    ] }),
    ref: (a) => a.filter((v, i) => a.slice(i + 1).every((w) => v > w)).length,
    tests: (rnd) => [[[16, 17, 4, 3, 5, 2]], [[-3, -5]], [[0]], [[-1, -2, -3]], ...Array.from({ length: 30 }, () => [randArr(rnd, -9, 9)])],
    why: 'Starting from 0 means a value of 0 or less is never counted, even when it is the last element (which is always a leader). best must start below every possible value.',
  },
  {
    key: 'gcd-loop', tier: 'B', purpose: 'return the greatest common divisor of two positive numbers', fixable: true,
    fn: () => ({ name: 'gcd', params: [['a', 'int'], ['b', 'int']], ret: 'int', body: [
      ['while', 'b != 0', [
        ['let', 't', 'int', 'a % b'],
        variants({ bug: ['set', 'a', 't'], fix: ['set', 'a', 'b'], w1: ['set', 'a', 'b + 1'], w2: ['set', 'a', 't * 2'], w3: ['set', 'a', 't + 1'] }, 'bug'),
        ['set', 'b', 't'],
      ]],
      ['ret', 'a'],
    ] }),
    ref: (a, b) => { while (b) [a, b] = [b, a % b]; return a; },
    tests: (rnd) => [[12, 18], [7, 7], [9, 4], ...Array.from({ length: 30 }, () => [ri(rnd, 1, 60), ri(rnd, 1, 60)])],
    why: 'Euclid\'s step replaces (a, b) with (b, a % b). Setting a to the remainder loses the old b, so a and b become equal and the result is wrong.',
  },
  {
    key: 'parens', tier: 'B', purpose: 'return whether a string of ( and ) brackets is balanced', fixable: true,
    fn: () => ({ name: 'is_balanced', params: [['s', 'str']], ret: 'bool', body: [
      ['let', 'depth', 'int', '0'],
      ['each', 'c', 'char', 's', [
        ['if', "c == '('", [['inc', 'depth', '1']], [['set', 'depth', 'depth - 1']]],
        ['if', 'depth < 0', [['ret', 'false']]],
      ]],
      variants({ bug: ['ret', 'true'], fix: ['ret', 'depth == 0'], w1: ['ret', 'depth >= 0'], w2: ['ret', 'depth != 0'], w3: ['ret', 'depth > 0'] }, 'bug'),
    ] }),
    ref: (s) => { let d = 0; for (const c of s) { d += c === '(' ? 1 : -1; if (d < 0) return false; } return d === 0; },
    tests: (rnd) => [['()'], ['(()'], [')('], ['(())()'], [''], ...Array.from({ length: 40 }, () => [randWord(rnd, '()', ri(rnd, 1, 8))])],
    why: 'The loop catches a ) with no matching (, but not ( brackets left open at the end, such as "(()". The final answer must check that depth is back to 0.',
  },
  {
    key: 'min-index', tier: 'B', purpose: 'return the index of the first occurrence of the smallest value', fixable: true,
    fn: () => ({ name: 'index_of_min', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'best', 'int', '0'],
      ['for', 'i', '1', 'alen(nums)', {}, [
        variants({ bug: ['if', 'nums[i] <= nums[best]', [['set', 'best', 'i']]], fix: ['if', 'nums[i] < nums[best]', [['set', 'best', 'i']]], w1: ['if', 'nums[i] > nums[best]', [['set', 'best', 'i']]], w2: ['if', 'nums[i] != nums[best]', [['set', 'best', 'i']]], w3: ['if', 'nums[i] < nums[i - 1]', [['set', 'best', 'i']]] }, 'bug'),
      ]],
      ['ret', 'best'],
    ] }),
    ref: (a) => a.indexOf(Math.min(...a)),
    tests: (rnd) => [[[3, 1, 1]], [[2, 2]], [[5]], [[4, 3, 9, 3]], ...Array.from({ length: 30 }, () => [randArr(rnd, 0, 4)])],
    why: 'With <=, a later value equal to the smallest replaces the earlier one, so it returns the last smallest, not the first. Use < to keep the first.',
  },

  // ---------------------------------------------------------- hard
  {
    key: 'kadane', tier: 'C', purpose: 'return the largest sum of any non-empty run of neighbouring values', fixable: true,
    fn: () => ({ name: 'max_subarray', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'cur', 'int', '0'], ['let', 'best', 'int', 'nums[0]'],
      ['each', 'x', 'int', 'nums', [
        variants({ bug: ['set', 'cur', 'cur + x'], fix: ['set', 'cur', 'amax(x, cur + x)'], w1: ['set', 'cur', 'amax(0, cur + x)'], w2: ['set', 'cur', 'amax(cur, x)'], w3: ['set', 'cur', 'x'] }, 'bug'),
        ['set', 'best', 'amax(best, cur)'],
      ]],
      ['ret', 'best'],
    ] }),
    ref: (a) => { let best = -Infinity; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; best = Math.max(best, s); } } return best; },
    tests: (rnd) => [[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], [[-3, -1, -2]], [[5]], [[2, -8, 3]], ...Array.from({ length: 40 }, () => [randArr(rnd, -9, 9)])],
    why: 'The running sum never restarts, so one very negative stretch drags down everything after it. At each step, start fresh from x whenever that beats carrying the old sum: cur = max(x, cur + x).',
  },
  {
    key: 'power', tier: 'C', purpose: 'return base raised to the power exp (exp ≥ 0) using fast exponentiation', fixable: true,
    fn: () => ({ name: 'power', params: [['base', 'int'], ['exp', 'int']], ret: 'int', body: [
      ['let', 'result', 'int', '1'],
      ['while', 'exp > 0', [
        ['if', 'exp % 2 == 1', [['set', 'result', 'result * base']]],
        variants({ bug: ['set', 'base', 'base * 2'], fix: ['set', 'base', 'base * base'], w1: ['set', 'base', 'base + base'], w2: ['set', 'base', 'result * base'], w3: ['set', 'base', 'base * exp'] }, 'bug'),
        ['set', 'exp', 'idiv(exp, 2)'],
      ]],
      ['ret', 'result'],
    ] }),
    ref: (b, e) => b ** e,
    tests: () => [[2, 10], [3, 4], [1, 9], [3, 0], [2, 1], [3, 7], [2, 5], [3, 9]],
    why: 'Each time exp is halved, base must be squared (b, b², b⁴, …). Doubling it instead only happens to work when the base is 2.',
  },
  {
    key: 'words', tier: 'C', purpose: 'return how many words a sentence has, where words are separated by one or more spaces', fixable: true,
    fn: () => ({ name: 'count_words', params: [['s', 'str']], ret: 'int', body: [
      ['let', 'count', 'int', '0'], ['let', 'inWord', 'bool', 'false'],
      ['each', 'c', 'char', 's', [
        ['if', "c != ' '", [['if', '!inWord', [['inc', 'count', '1']]], ['set', 'inWord', 'true']],
          [variants({ bug: ['set', 'inWord', 'true'], fix: ['set', 'inWord', 'false'], w1: ['inc', 'count', '1'], w2: ['set', 'inWord', '!inWord'], w3: ['set', 'count', 'count - 1'] }, 'bug')]],
      ]],
      ['ret', 'count'],
    ] }),
    ref: (s) => s.split(' ').filter(Boolean).length,
    tests: (rnd) => [['hello world'], ['  two   words '], ['one'], [''], ['a b c'], ...Array.from({ length: 30 }, () => [randWord(rnd, 'ab  ')])],
    why: 'On a space, inWord is set to true instead of false, so after the first word every later word looks like a continuation and is not counted. A space ends the current word.',
  },
  {
    key: 'count-primes', tier: 'C', purpose: 'return how many prime numbers there are from 2 to n', fixable: true,
    fn: () => ({ name: 'count_primes', params: [['n', 'int']], ret: 'int', body: [
      ['let', 'count', 'int', '0'],
      ['for', 'k', '2', 'n', { incl: true }, [
        ['let', 'prime', 'bool', 'true'], ['let', 'd', 'int', '2'],
        variants({ bug: ['while', 'd * d < k', 'BODY'], fix: ['while', 'd * d <= k', 'BODY'], w1: ['while', 'd < idiv(k, 2)', 'BODY'], w2: ['while', 'd <= k', 'BODY'], w3: ['while', 'd * d > k', 'BODY'] }, 'bug'),
        ['if', 'prime', [['inc', 'count', '1']]],
      ]],
      ['ret', 'count'],
    ] }),
    ref: (n) => { let c = 0; for (let k = 2; k <= n; k++) { let p = true; for (let d = 2; d < k; d++) if (k % d === 0) p = false; if (p) c++; } return c; },
    tests: () => Array.from({ length: 40 }, (_, i) => [i + 1]),
    why: 'With d * d < k, a square of a prime such as 4, 9 or 25 is never tested with its square root, so it is counted as prime. The divisor must go up to and including √k.',
  },

  // ---------------------------------------------------------- very hard
  {
    key: 'two-sum-sorted', tier: 'D', purpose: 'return whether two different positions of the sorted list add up to target', fixable: true,
    fn: () => ({ name: 'has_pair', params: [['nums', 'int[]'], ['target', 'int']], ret: 'bool', body: [
      ['let', 'i', 'int', '0'], ['let', 'j', 'int', 'alen(nums) - 1'],
      ['while', 'i < j', [
        ['let', 'sum', 'int', 'nums[i] + nums[j]'],
        ['if', 'sum == target', [['ret', 'true']]],
        ['if', 'sum < target', [variants({ bug: ['set', 'j', 'j - 1'], fix: ['set', 'i', 'i + 1'], w1: ['set', 'i', 'i + 2'], w2: ['set', 'i', 'j'], w3: ['set', 'j', 'j - 2'] }, 'bug')], [['set', 'j', 'j - 1']]],
      ]],
      ['ret', 'false'],
    ] }),
    ref: (a, t) => a.some((v, i) => a.some((w, j) => i < j && v + w === t)),
    tests: (rnd) => [[[1, 2, 4, 7], 9], [[1, 3, 5], 4], [[2, 2], 4], [[1, 5], 7], ...Array.from({ length: 40 }, () => [randArr(rnd, 0, 12).sort((x, y) => x - y), ri(rnd, 0, 20)])],
    why: 'When the sum is too small, the smaller number must grow, so the left pointer moves right. Moving j makes the sum even smaller and skips valid pairs.',
  },
  {
    key: 'majority', tier: 'D', purpose: 'return the value that appears in more than half of the positions (the list always has one), using Boyer–Moore voting', fixable: true,
    fn: () => ({ name: 'majority', params: [['nums', 'int[]']], ret: 'int', body: [
      ['let', 'cand', 'int', '0'], ['let', 'count', 'int', '0'],
      ['each', 'x', 'int', 'nums', [
        ['if', 'count == 0', [['set', 'cand', 'x']]],
        ['if', 'x == cand', [['inc', 'count', '1']], [variants({ bug: ['set', 'count', '0'], fix: ['set', 'count', 'count - 1'], w1: ['set', 'cand', 'x'], w2: ['set', 'count', 'count + 1'], w3: ['set', 'count', 'count - 2'] }, 'bug')]],
      ]],
      ['ret', 'cand'],
    ] }),
    ref: (a) => a.find((v) => a.filter((w) => w === v).length * 2 > a.length),
    tests: (rnd) => [[[2, 2, 1, 1, 2]], [[3, 3, 4]], [[5]], [[1, 2, 2, 2, 1, 1, 1, 1, 2, 2, 1]], ...Array.from({ length: 40 }, () => {
      const n = ri(rnd, 1, 9), m = ri(rnd, 0, 4); const k = Math.floor(n / 2) + 1;
      const a = [...Array(k).fill(m), ...Array.from({ length: n - k }, () => ri(rnd, 0, 4))];
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return [a];
    })],
    why: 'A different value should cancel just one vote: count - 1. Resetting count to 0 throws away all the candidate\'s earlier votes, so a minority value can take over.',
  },
];

// Binary search body is shared by both versions of its while line.
const BSEARCH_BODY = [
  ['let', 'mid', 'int', 'idiv(low + high, 2)'],
  ['if', 'nums[mid] == target', [['ret', 'mid']], [['if', 'nums[mid] < target', [['set', 'low', 'mid + 1']], [['set', 'high', 'mid - 1']]]]],
];
const PRIME_BODY = [['if', 'k % d == 0', [['set', 'prime', 'false'], ['break']]], ['inc', 'd', '1']];
// Fills in loop bodies shared by every version of a marked while line.
function buildFn(fam) {
  const f = fam.fn();
  const body = { bsearch: BSEARCH_BODY, 'count-primes': PRIME_BODY }[fam.key];
  (function walk(list) {
    for (const st of list) {
      if (!st) continue;
      if (st.variants) { for (const v of Object.values(st.variants)) if (v && v[2] === 'BODY') v[2] = body; continue; }
      if (Array.isArray(st)) for (const part of st) if (Array.isArray(part) && part.some(Array.isArray)) walk(part);
    }
  })(f.body);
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
      tier: fam.tier,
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
      tier: fam.tier,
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
