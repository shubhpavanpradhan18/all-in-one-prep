// "What does this function do?" The function is called `mystery` and the
// student picks its purpose from four descriptions.
//
// Every description in a pool has its own small JavaScript reference. check()
// runs the snippet on many random inputs and keeps only the descriptions
// whose reference agrees on all of them. Exactly one must survive, and it
// must be the answer, so a wrong option can never secretly also be right.

const { LANGS, LANG_NAMES, renderFunction, jsFunction } = require('./ir');

const TAGS = ['Amazon', 'TCS', 'Infosys', 'Capgemini', 'Accenture'];

// Fixed-seed random inputs, so checks repeat exactly.
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
const ri = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const digits = (n) => String(n).split('').map(Number);

// ---------------------------------------------------------------- description pools
const POOLS = {
  num: {
    inputs: (rnd) => [[1], [7], [10], [36], [100], [1023], ...Array.from({ length: 60 }, () => [ri(rnd, 1, 40)]), ...Array.from({ length: 40 }, () => [ri(rnd, 41, 99999)])],
    refs: {
      'returns the sum of the digits of n': (n) => digits(n).reduce((a, b) => a + b, 0),
      'returns the product of the digits of n': (n) => digits(n).reduce((a, b) => a * b, 1),
      'returns n with its digits reversed': (n) => Number(String(n).split('').reverse().join('')),
      'returns how many digits n has': (n) => String(n).length,
      'returns the largest digit of n': (n) => Math.max(...digits(n)),
      'returns how many 1s there are in the binary form of n': (n) => n.toString(2).split('1').length - 1,
      'returns how many binary digits n has': (n) => n.toString(2).length,
      'returns how many numbers divide n exactly': (n) => { let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0) c++; return c; },
      'returns the sum of all numbers that divide n exactly': (n) => { let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0) c += d; return c; },
      'returns the nth Fibonacci number (0, 1, 1, 2, 3, 5, …)': (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; },
      'returns the sum 1 + 2 + … + n': (n) => (n * (n + 1)) / 2,
      'returns the largest power of 2 that is at most n': (n) => 2 ** Math.floor(Math.log2(n)),
      'returns how many zeros n! (n factorial) ends with': (n) => { let z = 0; for (let k = 1; k <= n; k++) { let m = k; while (m % 5 === 0) { z++; m /= 5; } } return z; },
      'returns n written in binary, read as a decimal number (5 → 101)': (n) => Number(n.toString(2)),
      'returns the smallest number above 1 that divides n': (n) => { for (let d = 2; d <= n; d++) if (n % d === 0) return d; return n; },
      'returns how many numbers from 1 to n are divisible by 3 or 5': (n) => Math.floor(n / 3) + Math.floor(n / 5) - Math.floor(n / 15),
      'returns the sum of the even digits of n': (n) => digits(n).filter((d) => d % 2 === 0).reduce((a, b) => a + b, 0),
      'returns n rounded down to a multiple of 10': (n) => n - (n % 10),
    },
  },
  numcheck: {
    inputs: (rnd) => [[1], [2], [4], [6], [9], [28], [49], [64], [121], [496], [1001], ...Array.from({ length: 80 }, () => [ri(rnd, 1, 600)])],
    refs: {
      'returns whether n is a power of 2': (n) => (n & (n - 1)) === 0,
      'returns whether n is a perfect square': (n) => Number.isInteger(Math.sqrt(n)),
      'returns whether n reads the same backwards (a palindrome number)': (n) => String(n) === String(n).split('').reverse().join(''),
      'returns whether n equals the sum of its divisors other than itself (a perfect number)': (n) => { let s = 0; for (let d = 1; d < n; d++) if (n % d === 0) s += d; return s === n; },
      'returns whether n is prime': (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; },
      'returns whether the sum of the digits of n is even': (n) => digits(n).reduce((a, b) => a + b, 0) % 2 === 0,
      'returns whether n is a multiple of 3': (n) => n % 3 === 0,
    },
  },
  list: {
    inputs: (rnd) => [[[5]], [[3, 3]], [[1, 2, 3]], [[9, 1, 9]], [[2, 4, 6, 1]], [[1, 7, 3, 6, 5, 6]], [[2, 1, -1]], [[-2, -5, -1]], ...Array.from({ length: 80 }, () => {
      const a = Array.from({ length: ri(rnd, 1, 8) }, () => ri(rnd, rnd() < 0.3 ? -6 : 0, 9));
      return [rnd() < 0.25 ? a.sort((x, y) => x - y) : a];
    })],
    refs: {
      'returns the position of the first largest value': (a) => a.indexOf(Math.max(...a)),
      'returns the position of the last largest value': (a) => a.lastIndexOf(Math.max(...a)),
      'returns the largest value': (a) => Math.max(...a),
      'returns how many values are bigger than the value just before them': (a) => a.filter((v, i) => i > 0 && v > a[i - 1]).length,
      'returns the length of the longest stretch of equal neighbouring values': (a) => { let best = 1, cur = 1; for (let i = 1; i < a.length; i++) { cur = a[i] === a[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return best; },
      'returns how many even values the list has': (a) => a.filter((v) => v % 2 === 0).length,
      'returns the sum of the values at even positions (0, 2, 4, …)': (a) => a.reduce((s, v, i) => (i % 2 === 0 ? s + v : s), 0),
      'returns the sum of the even values': (a) => a.reduce((s, v) => (v % 2 === 0 ? s + v : s), 0),
      'returns the difference between the largest and smallest values': (a) => Math.max(...a) - Math.min(...a),
      'returns how many distinct values the list has': (a) => new Set(a).size,
      'returns the largest sum of any run of neighbouring values': (a) => { let best = -Infinity; for (let i = 0; i < a.length; i++) { let t = 0; for (let j = i; j < a.length; j++) { t += a[j]; best = Math.max(best, t); } } return best; },
      'returns how many times the most common value appears': (a) => Math.max(...a.map((v) => a.filter((w) => w === v).length)),
      'returns the length of the longest strictly increasing run of neighbours': (a) => { let best = 1, cur = 1; for (let i = 1; i < a.length; i++) { cur = a[i] > a[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return best; },
      'returns how many pairs of positions i < j have a[i] > a[j]': (a) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++; return c; },
      'returns the first position where the sum on its left equals the sum on its right, or -1': (a) => { for (let i = 0; i < a.length; i++) { const l = a.slice(0, i).reduce((x, y) => x + y, 0), r = a.slice(i + 1).reduce((x, y) => x + y, 0); if (l === r) return i; } return -1; },
    },
  },
  check: {
    inputs: (rnd) => [[[5]], [[3, 3]], [[1, 2, 3]], [[3, 2, 1]], [[1, 1, 2]], [[1, 3, 2]], [[0, 4, 6, 2]], [[2, 4, 6]], [[1, 5, 5, 2]], ...Array.from({ length: 80 }, () => {
      const a = Array.from({ length: ri(rnd, 1, 6) }, () => ri(rnd, 0, 6));
      return [rnd() < 0.3 ? a.sort((x, y) => x - y) : rnd() < 0.2 ? [...new Set(a)] : a];
    })],
    refs: {
      'returns whether the list is in non-decreasing order': (a) => a.every((v, i) => i === 0 || v >= a[i - 1]),
      'returns whether the list is in strictly increasing order': (a) => a.every((v, i) => i === 0 || v > a[i - 1]),
      'returns whether any value appears more than once': (a) => new Set(a).size < a.length,
      'returns whether two neighbouring values are equal': (a) => a.some((v, i) => i > 0 && v === a[i - 1]),
      'returns whether every value is different': (a) => new Set(a).size === a.length,
      'returns whether the list reads the same backwards': (a) => a.join() === [...a].reverse().join(),
      'returns whether the values strictly rise and then strictly fall, like a mountain': (a) => { const n = a.length; let i = 0; while (i + 1 < n && a[i] < a[i + 1]) i++; if (i === 0 || i === n - 1) return false; while (i + 1 < n && a[i] > a[i + 1]) i++; return i === n - 1; },
      'returns whether every value is even': (a) => a.every((v) => v % 2 === 0),
      'returns whether every value is smaller than the last one': (a) => a.every((v, i) => i === a.length - 1 || v < a[a.length - 1]),
    },
  },
  word: {
    inputs: (rnd) => [['a'], ['aa'], ['ab'], ['abba'], ['aabbbc'], ...Array.from({ length: 80 }, () => [Array.from({ length: ri(rnd, 1, 8) }, () => 'aabbc'[ri(rnd, 0, 4)]).join('')])],
    refs: {
      'returns how many different characters the word has': (s) => new Set(s).size,
      'returns the length of the longest run of one repeated character': (s) => { let best = 1, cur = 1; for (let i = 1; i < s.length; i++) { cur = s[i] === s[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return best; },
      'returns the position of the first character that appears only once, or -1': (s) => { for (let i = 0; i < s.length; i++) if (s.indexOf(s[i]) === s.lastIndexOf(s[i])) return i; return -1; },
      'returns the position of the last character that appears only once, or -1': (s) => { for (let i = s.length - 1; i >= 0; i--) if (s.indexOf(s[i]) === s.lastIndexOf(s[i])) return i; return -1; },
      'returns how many times the first character appears': (s) => [...s].filter((c) => c === s[0]).length,
      'returns how many characters appear more than once': (s) => [...new Set(s)].filter((c) => s.indexOf(c) !== s.lastIndexOf(c)).length,
      'returns how many groups of equal neighbouring characters the word has': (s) => [...s].filter((c, i) => i === 0 || c !== s[i - 1]).length,
      'returns how many times the last character appears': (s) => [...s].filter((c) => c === s[s.length - 1]).length,
    },
  },
  text: {
    inputs: (rnd) => [['a'], ['ab'], ['abc'], ['abcd'], ...Array.from({ length: 60 }, () => [Array.from({ length: ri(rnd, 1, 9) }, () => (rnd() < 0.5 ? 'aab' : 'abcdefgh')[ri(rnd, 0, 2)] + 'abcdefgh'[ri(rnd, 0, 7)]).join('')])],
    refs: {
      'returns the characters at even positions (0, 2, 4, …)': (s) => [...s].filter((_, i) => i % 2 === 0).join(''),
      'returns the characters at odd positions (1, 3, 5, …)': (s) => [...s].filter((_, i) => i % 2 === 1).join(''),
      'returns the word reversed': (s) => [...s].reverse().join(''),
      'returns the first half of the word': (s) => s.slice(0, Math.floor(s.length / 2)),
      'returns the word with each character written twice': (s) => [...s].map((c) => c + c).join(''),
      'returns the word with the first and last characters swapped': (s) => (s.length < 2 ? s : s[s.length - 1] + s.slice(1, -1) + s[0]),
      'returns the word with each run of repeated characters squeezed to one': (s) => [...s].filter((c, i) => i === 0 || c !== s[i - 1]).join(''),
      'returns the word rotated left by one place (abc → bca)': (s) => s.slice(1) + s[0],
      'returns the word without its last character': (s) => s.slice(0, -1),
    },
  },
};

// ---------------------------------------------------------------- the snippets
const M = (params, ret, body) => ({ name: 'mystery', params, ret, body });
const N = [['n', 'int']], A = [['a', 'int[]']], S = [['s', 'str']];

const snippets = [
  { pool: 'num', tier: 'A', answer: 'returns the sum of the digits of n', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['while', 'n > 0', [['inc', 'r', 'n % 10'], ['set', 'n', 'idiv(n, 10)']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'A', answer: 'returns n with its digits reversed', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['while', 'n > 0', [['set', 'r', 'r * 10 + n % 10'], ['set', 'n', 'idiv(n, 10)']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'B', answer: 'returns how many 1s there are in the binary form of n', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['while', 'n > 0', [['inc', 'r', 'n % 2'], ['set', 'n', 'idiv(n, 2)']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'A', answer: 'returns how many numbers divide n exactly', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['for', 'd', '1', 'n', { incl: true }, [['if', 'n % d == 0', [['inc', 'r', '1']]]]], ['ret', 'r']]) },
  { pool: 'num', tier: 'B', answer: 'returns the nth Fibonacci number (0, 1, 1, 2, 3, 5, …)', small: true, fn: M(N, 'int', [
    ['let', 'x', 'int', '0'], ['let', 'y', 'int', '1'],
    ['for', 'i', '0', 'n', {}, [['let', 't', 'int', 'x + y'], ['set', 'x', 'y'], ['set', 'y', 't']]], ['ret', 'x']]) },
  { pool: 'num', tier: 'A', answer: 'returns the largest digit of n', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['while', 'n > 0', [['set', 'r', 'amax(r, n % 10)'], ['set', 'n', 'idiv(n, 10)']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'B', answer: 'returns the largest power of 2 that is at most n', fn: M(N, 'int', [
    ['let', 'p', 'int', '1'], ['while', 'p * 2 <= n', [['set', 'p', 'p * 2']]], ['ret', 'p']]) },
  { pool: 'list', tier: 'B', answer: 'returns the position of the first largest value', fn: M(A, 'int', [
    ['let', 'k', 'int', '0'], ['for', 'i', '1', 'alen(a)', {}, [['if', 'a[i] > a[k]', [['set', 'k', 'i']]]]], ['ret', 'k']]) },
  { pool: 'list', tier: 'B', answer: 'returns how many values are bigger than the value just before them', fn: M(A, 'int', [
    ['let', 'r', 'int', '0'], ['for', 'i', '1', 'alen(a)', {}, [['if', 'a[i] > a[i - 1]', [['inc', 'r', '1']]]]], ['ret', 'r']]) },
  { pool: 'list', tier: 'B', answer: 'returns the length of the longest stretch of equal neighbouring values', fn: M(A, 'int', [
    ['let', 'best', 'int', '1'], ['let', 'cur', 'int', '1'],
    ['for', 'i', '1', 'alen(a)', {}, [['if', 'a[i] == a[i - 1]', [['inc', 'cur', '1']], [['set', 'cur', '1']]], ['set', 'best', 'amax(best, cur)']]],
    ['ret', 'best']]) },
  { pool: 'list', tier: 'A', answer: 'returns the sum of the values at even positions (0, 2, 4, …)', fn: M(A, 'int', [
    ['let', 'r', 'int', '0'], ['for', 'i', '0', 'alen(a)', { step: 2 }, [['inc', 'r', 'a[i]']]], ['ret', 'r']]) },
  { pool: 'list', tier: 'A', answer: 'returns the difference between the largest and smallest values', fn: M(A, 'int', [
    ['let', 'hi', 'int', 'a[0]'], ['let', 'lo', 'int', 'a[0]'],
    ['each', 'x', 'int', 'a', [['set', 'hi', 'amax(hi, x)'], ['set', 'lo', 'amin(lo, x)']]], ['ret', 'hi - lo']]) },
  { pool: 'check', tier: 'A', answer: 'returns whether the list is in non-decreasing order', fn: M(A, 'bool', [
    ['for', 'i', '1', 'alen(a)', {}, [['if', 'a[i] < a[i - 1]', [['ret', 'false']]]]], ['ret', 'true']]) },
  { pool: 'check', tier: 'B', answer: 'returns whether any value appears more than once', fn: M(A, 'bool', [
    ['for', 'i', '0', 'alen(a)', {}, [['for', 'j', 'i + 1', 'alen(a)', {}, [['if', 'a[i] == a[j]', [['ret', 'true']]]]]]], ['ret', 'false']]) },
  { pool: 'check', tier: 'B', answer: 'returns whether the list reads the same backwards', fn: M(A, 'bool', [
    ['let', 'n', 'int', 'alen(a)'],
    ['for', 'i', '0', 'idiv(n, 2)', {}, [['if', 'a[i] != a[n - 1 - i]', [['ret', 'false']]]]], ['ret', 'true']]) },
  { pool: 'word', tier: 'B', answer: 'returns how many different characters the word has', fn: M(S, 'int', [
    ['let', 'seen', 'map', null], ['each', 'c', 'char', 's', [['call', 'mapInc(seen, c)']]], ['ret', 'mapSize(seen)']]) },
  { pool: 'word', tier: 'B', answer: 'returns the length of the longest run of one repeated character', fn: M(S, 'int', [
    ['let', 'best', 'int', '1'], ['let', 'cur', 'int', '1'],
    ['for', 'i', '1', 'slen(s)', {}, [['if', 'ch(s, i) == ch(s, i - 1)', [['inc', 'cur', '1'], ['set', 'best', 'amax(best, cur)']], [['set', 'cur', '1']]]]],
    ['ret', 'best']]) },
  { pool: 'word', tier: 'C', answer: 'returns the position of the first character that appears only once, or -1', fn: M(S, 'int', [
    ['let', 'freq', 'map', null], ['each', 'c', 'char', 's', [['call', 'mapInc(freq, c)']]],
    ['for', 'i', '0', 'slen(s)', {}, [['if', 'mapGet(freq, ch(s, i)) == 1', [['ret', 'i']]]]], ['ret', '-1']]) },
  { pool: 'text', tier: 'A', answer: 'returns the characters at even positions (0, 2, 4, …)', fn: M(S, 'str', [
    ['let', 'out', 'str', '""'], ['for', 'i', '0', 'slen(s)', { step: 2 }, [['inc', 'out', 'ch(s, i)']]], ['ret', 'out']]) },
  { pool: 'text', tier: 'A', answer: 'returns the word with each character written twice', fn: M(S, 'str', [
    ['let', 'out', 'str', '""'], ['each', 'c', 'char', 's', [['inc', 'out', 'c'], ['inc', 'out', 'c']]], ['ret', 'out']]) },

  // ---- added: more snippets across difficulty levels
  { pool: 'numcheck', tier: 'B', answer: 'returns whether n is a power of 2', fn: M(N, 'bool', [
    ['while', 'n % 2 == 0', [['set', 'n', 'idiv(n, 2)']]], ['ret', 'n == 1']]) },
  { pool: 'numcheck', tier: 'B', answer: 'returns whether n is a perfect square', fn: M(N, 'bool', [
    ['let', 'i', 'int', '1'], ['while', 'i * i < n', [['inc', 'i', '1']]], ['ret', 'i * i == n']]) },
  { pool: 'numcheck', tier: 'B', answer: 'returns whether n reads the same backwards (a palindrome number)', fn: M(N, 'bool', [
    ['let', 'r', 'int', '0'], ['let', 'm', 'int', 'n'],
    ['while', 'm > 0', [['set', 'r', 'r * 10 + m % 10'], ['set', 'm', 'idiv(m, 10)']]], ['ret', 'r == n']]) },
  { pool: 'numcheck', tier: 'C', answer: 'returns whether n equals the sum of its divisors other than itself (a perfect number)', fn: M(N, 'bool', [
    ['let', 's', 'int', '0'], ['for', 'd', '1', 'n', {}, [['if', 'n % d == 0', [['inc', 's', 'd']]]]], ['ret', 's == n']]) },
  { pool: 'num', tier: 'D', answer: 'returns how many zeros n! (n factorial) ends with', fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['let', 'p', 'int', '5'],
    ['while', 'p <= n', [['inc', 'r', 'idiv(n, p)'], ['set', 'p', 'p * 5']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'C', answer: 'returns n written in binary, read as a decimal number (5 → 101)', small: true, fn: M(N, 'int', [
    ['let', 'r', 'int', '0'], ['let', 'p', 'int', '1'],
    ['while', 'n > 0', [['inc', 'r', 'n % 2 * p'], ['set', 'p', 'p * 10'], ['set', 'n', 'idiv(n, 2)']]], ['ret', 'r']]) },
  { pool: 'num', tier: 'B', answer: 'returns the smallest number above 1 that divides n', min: 2, fn: M(N, 'int', [
    ['let', 'd', 'int', '2'], ['while', 'n % d != 0', [['inc', 'd', '1']]], ['ret', 'd']]) },
  { pool: 'num', tier: 'B', answer: 'returns how many numbers from 1 to n are divisible by 3 or 5', fn: M(N, 'int', [
    ['let', 'c', 'int', '0'], ['for', 'i', '1', 'n', { incl: true }, [['if', 'i % 3 == 0 || i % 5 == 0', [['inc', 'c', '1']]]]], ['ret', 'c']]) },
  { pool: 'list', tier: 'C', answer: 'returns the largest sum of any run of neighbouring values', fn: M(A, 'int', [
    ['let', 'cur', 'int', '0'], ['let', 'best', 'int', 'a[0]'],
    ['each', 'x', 'int', 'a', [['set', 'cur', 'amax(x, cur + x)'], ['set', 'best', 'amax(best, cur)']]], ['ret', 'best']]) },
  { pool: 'list', tier: 'B', answer: 'returns how many times the most common value appears', fn: M(A, 'int', [
    ['let', 'best', 'int', '0'],
    ['for', 'i', '0', 'alen(a)', {}, [['let', 'c', 'int', '0'], ['for', 'j', '0', 'alen(a)', {}, [['if', 'a[j] == a[i]', [['inc', 'c', '1']]]]], ['set', 'best', 'amax(best, c)']]],
    ['ret', 'best']]) },
  { pool: 'list', tier: 'B', answer: 'returns the length of the longest strictly increasing run of neighbours', fn: M(A, 'int', [
    ['let', 'best', 'int', '1'], ['let', 'cur', 'int', '1'],
    ['for', 'i', '1', 'alen(a)', {}, [['if', 'a[i] > a[i - 1]', [['inc', 'cur', '1']], [['set', 'cur', '1']]], ['set', 'best', 'amax(best, cur)']]],
    ['ret', 'best']]) },
  { pool: 'list', tier: 'C', answer: 'returns how many pairs of positions i < j have a[i] > a[j]', fn: M(A, 'int', [
    ['let', 'c', 'int', '0'],
    ['for', 'i', '0', 'alen(a)', {}, [['for', 'j', 'i + 1', 'alen(a)', {}, [['if', 'a[i] > a[j]', [['inc', 'c', '1']]]]]]], ['ret', 'c']]) },
  { pool: 'list', tier: 'D', answer: 'returns the first position where the sum on its left equals the sum on its right, or -1', fn: M(A, 'int', [
    ['let', 'total', 'int', '0'], ['each', 'x', 'int', 'a', [['inc', 'total', 'x']]],
    ['let', 'left', 'int', '0'],
    ['for', 'i', '0', 'alen(a)', {}, [['if', 'left == total - left - a[i]', [['ret', 'i']]], ['inc', 'left', 'a[i]']]],
    ['ret', '-1']]) },
  { pool: 'check', tier: 'D', answer: 'returns whether the values strictly rise and then strictly fall, like a mountain', fn: M(A, 'bool', [
    ['let', 'n', 'int', 'alen(a)'], ['let', 'i', 'int', '0'],
    ['while', 'i + 1 < n && a[i] < a[i + 1]', [['inc', 'i', '1']]],
    ['if', 'i == 0 || i == n - 1', [['ret', 'false']]],
    ['while', 'i + 1 < n && a[i] > a[i + 1]', [['inc', 'i', '1']]],
    ['ret', 'i == n - 1']]) },
  { pool: 'check', tier: 'A', answer: 'returns whether every value is even', fn: M(A, 'bool', [
    ['each', 'x', 'int', 'a', [['if', 'x % 2 != 0', [['ret', 'false']]]]], ['ret', 'true']]) },
  { pool: 'word', tier: 'A', answer: 'returns how many groups of equal neighbouring characters the word has', fn: M(S, 'int', [
    ['let', 'g', 'int', '1'], ['for', 'i', '1', 'slen(s)', {}, [['if', 'ch(s, i) != ch(s, i - 1)', [['inc', 'g', '1']]]]], ['ret', 'g']]) },
  { pool: 'word', tier: 'B', answer: 'returns how many times the last character appears', fn: M(S, 'int', [
    ['let', 'c', 'int', '0'], ['each', 'x', 'char', 's', [['if', 'x == ch(s, slen(s) - 1)', [['inc', 'c', '1']]]]], ['ret', 'c']]) },
  { pool: 'text', tier: 'C', answer: 'returns the word with each run of repeated characters squeezed to one', fn: M(S, 'str', [
    ['let', 'out', 'str', '""'],
    ['each', 'c', 'char', 's', [['if', 'slen(out) == 0 || ch(out, slen(out) - 1) != c', [['inc', 'out', 'c']]]]], ['ret', 'out']]) },
  { pool: 'text', tier: 'B', answer: 'returns the word reversed', fn: M(S, 'str', [
    ['let', 'out', 'str', '""'], ['each', 'c', 'char', 's', [['set', 'out', 'cstr(c) + out']]], ['ret', 'out']]) },
  { pool: 'text', tier: 'B', answer: 'returns the word rotated left by one place (abc → bca)', fn: M(S, 'str', [
    ['let', 'out', 'str', '""'], ['for', 'i', '1', 'slen(s)', {}, [['inc', 'out', 'ch(s, i)']]], ['inc', 'out', 'ch(s, 0)'], ['ret', 'out']]) },
];

const same = (a, b) => String(a) === String(b);
function inputsFor(sn) {
  const all = POOLS[sn.pool].inputs(rng(sn.answer.length * 131));
  let out = sn.small ? all.filter(([n]) => n <= 40) : all; // Fibonacci and binary stay inside a 32-bit int
  if (sn.min) out = out.filter(([n]) => n >= sn.min);
  return out;
}
// Which of the given descriptions agree with the snippet on every input.
function matching(sn, descriptions) {
  const f = jsFunction(sn.fn);
  const inputs = inputsFor(sn);
  const outs = inputs.map((args) => f(...args.map((a) => (Array.isArray(a) ? [...a] : a))));
  return descriptions.filter((d) => inputs.every((args, i) => same(POOLS[sn.pool].refs[d](...args), outs[i])));
}

const template = {
  id: 'code-purpose', topic: 'Code Purpose', companyTier: 'B',
  count: snippets.length * LANGS.length,
  generate(r, i) {
    const sn = snippets[Math.floor(i / LANGS.length) % snippets.length];
    const lang = LANGS[(i + Math.floor(i / LANGS.length)) % LANGS.length];
    const others = Object.keys(POOLS[sn.pool].refs).filter((d) => d !== sn.answer);
    const distractors = r.shuffle(others).slice(0, 3);
    const code = renderFunction(sn.fn, lang).map((l) => l.text).join('\n');
    const cap = (d) => d[0].toUpperCase() + d.slice(1);
    return {
      tier: sn.tier,
      p: { idx: snippets.indexOf(sn), opts: [sn.answer, ...distractors] },
      text: `What does this ${LANG_NAMES[lang]} function do?\n\n${code}`,
      answer: cap(sn.answer),
      distractors: distractors.map(cap),
      explanation: `It ${sn.answer}. Try it by hand on a small input: ${describeRun(sn)}.`,
    };
  },
  check: ({ idx, opts }) => {
    const sn = snippets[idx];
    const ok = matching(sn, opts);
    if (ok.length !== 1) return `INVALID: ${ok.length} options match`;
    return ok[0][0].toUpperCase() + ok[0].slice(1);
  },
};

// A worked example for the explanation, e.g. mystery(1234) returns 10.
function describeRun(sn) {
  const sample = { num: [1234], numcheck: [121], list: [[3, 7, 7, 2, 7]], check: [[1, 3, 3, 5]], word: ['abbbca'], text: ['balloon'] }[sn.pool];
  const args = sn.small ? [7] : sample;
  const got = jsFunction(sn.fn)(...args.map((a) => (Array.isArray(a) ? [...a] : a)));
  const show = (a) => (Array.isArray(a) ? `[${a.join(', ')}]` : typeof a === 'string' ? `"${a}"` : a);
  return `mystery(${args.map(show).join(', ')}) returns ${show(got)}`;
}

module.exports = [{ ...template, companyTags: TAGS }];
module.exports.snippets = snippets;
module.exports.POOLS = POOLS;
module.exports.matching = matching;
module.exports.inputsFor = inputsFor;
