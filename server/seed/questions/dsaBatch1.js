// DSA batch 1: basics for Tier A/B (arrays, strings, hashing, two pointers,
// stack). This is what most mass-recruiter coding rounds and first technical
// interviews test. 28 problems.

const { problem, lines, nums, rand, randArray, randWord, SERVICE, MID, PRODUCT } = require('./dsaHelpers');

const MID_PRODUCT = [...MID, ...PRODUCT];

// ============================ Arrays (8) ============================
const arrays = [
  problem({
    title: 'Range sum queries',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given an array and several queries, each asking for the sum of the elements from position l to position r (1-based, inclusive), print the answer to every query.',
    inputFormat: 'First line: n and q. Second line: n integers. Next q lines: l and r.',
    outputFormat: 'q lines, one sum per query.',
    constraints: '1 ≤ n, q ≤ 10^5, −10^4 ≤ value ≤ 10^4, 1 ≤ l ≤ r ≤ n',
    tests: [
      { input: '5 3\n1 2 3 4 5\n1 3\n2 5\n4 4', expectedOutput: '6\n14\n4' },
      { input: '1 1\n-7\n1 1', expectedOutput: '-7' },
      { input: '4 2\n0 0 0 0\n1 4\n2 3', expectedOutput: '0\n0' },
      { input: '6 2\n3 -2 5 -1 4 0\n1 6\n2 4', expectedOutput: '9\n2' },
    ],
    explanation: 'Adding up each range separately is O(n) per query, too slow for 10^5 queries. Build a prefix-sum array once, where prefix[i] is the sum of the first i elements; then each query is prefix[r] − prefix[l − 1] in O(1). Total O(n + q).',
    solve: (input) => {
      const l = lines(input); const [n, q] = nums(l[0]); const a = nums(l[1]);
      const pre = [0]; for (let i = 0; i < n; i++) pre.push(pre[i] + a[i]);
      const out = [];
      for (let i = 0; i < q; i++) { const [x, y] = nums(l[2 + i]); out.push(pre[y] - pre[x - 1]); }
      return out.join('\n');
    },
    brute: (input) => {
      const l = lines(input); const [, q] = nums(l[0]); const a = nums(l[1]); const out = [];
      for (let i = 0; i < q; i++) { const [x, y] = nums(l[2 + i]); let s = 0; for (let j = x - 1; j < y; j++) s += a[j]; out.push(s); }
      return out.join('\n');
    },
    randomInput: () => {
      const n = rand(1, 8), q = rand(1, 5);
      const qs = Array.from({ length: q }, () => { const x = rand(1, n); return `${x} ${rand(x, n)}`; });
      return `${n} ${q}\n${randArray(n, -9, 9).join(' ')}\n${qs.join('\n')}`;
    },
  }),
  problem({
    title: 'Move zeros to the end',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'Move all zeros in the array to the end while keeping the order of the non-zero elements the same. Print the resulting array.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'n space-separated integers.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '5\n0 1 0 3 12', expectedOutput: '1 3 12 0 0' },
      { input: '1\n0', expectedOutput: '0' },
      { input: '4\n1 2 3 4', expectedOutput: '1 2 3 4' },
      { input: '6\n0 0 5 0 -1 2', expectedOutput: '5 -1 2 0 0 0' },
    ],
    explanation: 'Keep a write pointer. Walk through the array and copy each non-zero value to the write position, moving the pointer forward; then fill the rest with zeros. One pass, O(n) time, done in place. Sorting would break the required order.',
    solve: (input) => {
      const a = nums(lines(input)[1]); let w = 0;
      for (const x of a) if (x !== 0) a[w++] = x;
      while (w < a.length) a[w++] = 0;
      return a.join(' ');
    },
    brute: (input) => { const a = nums(lines(input)[1]); return [...a.filter((x) => x !== 0), ...a.filter((x) => x === 0)].join(' '); },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, -2, 3).map((x) => (x > 1 ? 0 : x)).join(' ')}`; },
  }),
  problem({
    title: 'Leaders in an array',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'An element is a leader if it is strictly greater than every element to its right. The last element is always a leader. Print all leaders in the order they appear.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'The leaders, space-separated.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '6\n16 17 4 3 5 2', expectedOutput: '17 5 2' },
      { input: '1\n5', expectedOutput: '5' },
      { input: '4\n1 2 3 4', expectedOutput: '4' },
      { input: '5\n5 5 5 5 5', expectedOutput: '5' },
    ],
    exampleCount: 1,
    explanation: 'Scan from right to left, tracking the largest value seen so far. An element is a leader if it is greater than that maximum. Collect leaders, then reverse them to restore the original order. O(n). Note "strictly greater": equal values to the right stop an element being a leader.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const out = []; let max = -Infinity;
      for (let i = a.length - 1; i >= 0; i--) if (a[i] > max) { out.push(a[i]); max = a[i]; }
      return out.reverse().join(' ');
    },
    brute: (input) => { const a = nums(lines(input)[1]); return a.filter((x, i) => a.slice(i + 1).every((y) => x > y)).join(' '); },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 6).join(' ')}`; },
  }),
  problem({
    title: 'Best time to buy and sell a stock',
    topic: 'Arrays', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'You are given the price of a stock on each day. Choose one day to buy and a later day to sell to make the maximum profit. Print that profit, or 0 if no profit is possible.',
    inputFormat: 'First line: n. Second line: n prices.',
    outputFormat: 'One integer: the maximum profit.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ price ≤ 10^4',
    tests: [
      { input: '6\n7 1 5 3 6 4', expectedOutput: '5' },
      { input: '5\n7 6 4 3 1', expectedOutput: '0' },
      { input: '1\n5', expectedOutput: '0' },
      { input: '2\n1 2', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'Track the lowest price so far. On each day, the best sale today is price − lowest; keep the maximum of those. One pass, O(n). Buying at the overall minimum and selling at the overall maximum fails when the maximum comes first.',
    solve: (input) => {
      const a = nums(lines(input)[1]); let low = Infinity, best = 0;
      for (const p of a) { low = Math.min(low, p); best = Math.max(best, p - low); }
      return String(best);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); let best = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) best = Math.max(best, a[j] - a[i]);
      return String(best);
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 20).join(' ')}`; },
  }),
  problem({
    title: 'Product of array except self',
    topic: 'Arrays', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'For each position i, print the product of all elements except the one at i. You may not use division (the array can contain zeros).',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'n space-separated integers.',
    constraints: '2 ≤ n ≤ 10^5, −10 ≤ value ≤ 10; every product fits in a 64-bit integer',
    tests: [
      { input: '4\n1 2 3 4', expectedOutput: '24 12 8 6' },
      { input: '5\n-1 1 0 -3 3', expectedOutput: '0 0 9 0 0' },
      { input: '2\n5 0', expectedOutput: '0 5' },
      { input: '3\n0 0 2', expectedOutput: '0 0 0' },
    ],
    exampleCount: 2,
    explanation: 'Multiply the product of everything to the left of i by the product of everything to the right. Fill the result with left products in one pass, then sweep from the right with a running right product. O(n) time, O(1) extra space. Dividing the total by a[i] breaks as soon as there is a zero.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const n = a.length; const res = new Array(n).fill(1);
      for (let i = 1; i < n; i++) res[i] = res[i - 1] * a[i - 1];
      let right = 1;
      for (let i = n - 1; i >= 0; i--) { res[i] *= right; right *= a[i]; }
      return res.map((x) => (Object.is(x, -0) ? 0 : x)).join(' ');
    },
    brute: (input) => {
      const a = nums(lines(input)[1]);
      return a.map((_, i) => a.reduce((p, x, j) => (j === i ? p : p * x), 1)).map((x) => (Object.is(x, -0) ? 0 : x)).join(' ');
    },
    randomInput: () => { const n = rand(2, 7); return `${n}\n${randArray(n, -4, 4).join(' ')}`; },
  }),
  problem({
    title: 'Majority element',
    topic: 'Arrays', companyTier: 'B', companyTags: MID,
    statement: 'Print the element that appears more than n/2 times, or -1 if there is no such element.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ value ≤ 10^9',
    tests: [
      { input: '7\n2 2 1 1 1 2 2', expectedOutput: '2' },
      { input: '3\n3 2 3', expectedOutput: '3' },
      { input: '4\n1 2 3 4', expectedOutput: '-1' },
      { input: '1\n9', expectedOutput: '9' },
      { input: '4\n1 1 2 2', expectedOutput: '-1' },
    ],
    exampleCount: 2,
    explanation: "Boyer–Moore voting: keep a candidate and a counter; a matching value adds 1, a different one subtracts 1, and at 0 the next value becomes the candidate. A true majority always survives as the candidate, but a candidate isn't always a majority, so count it once more to confirm. O(n) time, O(1) space.",
    solve: (input) => {
      const a = nums(lines(input)[1]); let cand = null, c = 0;
      for (const x of a) { if (c === 0) cand = x; c += x === cand ? 1 : -1; }
      return String(a.filter((x) => x === cand).length * 2 > a.length ? cand : -1);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]);
      const m = a.find((x) => a.filter((y) => y === x).length * 2 > a.length);
      return String(m === undefined ? -1 : m);
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 2).join(' ')}`; },
  }),
  problem({
    title: 'Equilibrium index',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'Find the first index i (0-based) where the sum of the elements to the left of i equals the sum of the elements to its right. An empty side sums to 0. Print -1 if no such index exists.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, −10^4 ≤ value ≤ 10^4',
    tests: [
      { input: '7\n-7 1 5 2 -4 3 0', expectedOutput: '3' },
      { input: '3\n1 2 3', expectedOutput: '-1' },
      { input: '1\n10', expectedOutput: '0' },
      { input: '5\n2 3 -1 8 4', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Compute the total once. Walk left to right keeping the left sum; the right sum at i is total − left − a[i]. The first index where they match is the answer. O(n), instead of re-adding both sides at every index (O(n²)).',
    solve: (input) => {
      const a = nums(lines(input)[1]); const total = a.reduce((s, x) => s + x, 0); let left = 0;
      for (let i = 0; i < a.length; i++) { if (left === total - left - a[i]) return String(i); left += a[i]; }
      return '-1';
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const sum = (arr) => arr.reduce((s, x) => s + x, 0);
      for (let i = 0; i < a.length; i++) if (sum(a.slice(0, i)) === sum(a.slice(i + 1))) return String(i);
      return '-1';
    },
    randomInput: () => { const n = rand(1, 8); return `${n}\n${randArray(n, -3, 3).join(' ')}`; },
  }),
  problem({
    title: 'Merge two sorted arrays',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given two arrays, each sorted in non-decreasing order, print a single sorted array containing all their elements.',
    inputFormat: 'First line: n and m. Second line: n sorted integers. Third line: m sorted integers.',
    outputFormat: 'n + m space-separated integers.',
    constraints: '1 ≤ n, m ≤ 10^5',
    tests: [
      { input: '3 3\n1 3 5\n2 4 6', expectedOutput: '1 2 3 4 5 6' },
      { input: '1 2\n5\n1 9', expectedOutput: '1 5 9' },
      { input: '2 2\n1 1\n1 1', expectedOutput: '1 1 1 1' },
      { input: '3 1\n-5 0 7\n0', expectedOutput: '-5 0 0 7' },
    ],
    explanation: 'Use two pointers, one per array. Repeatedly take the smaller front element; when one array runs out, copy the rest of the other. O(n + m), the merge step of merge sort. Concatenating and sorting works but costs O((n + m) log(n + m)).',
    solve: (input) => {
      const l = lines(input); const a = nums(l[1]), b = nums(l[2]); const out = []; let i = 0, j = 0;
      while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
      while (i < a.length) out.push(a[i++]);
      while (j < b.length) out.push(b[j++]);
      return out.join(' ');
    },
    brute: (input) => { const l = lines(input); return [...nums(l[1]), ...nums(l[2])].sort((x, y) => x - y).join(' '); },
    randomInput: () => {
      const n = rand(1, 6), m = rand(1, 6); const s = (k) => randArray(k, -5, 5).sort((x, y) => x - y).join(' ');
      return `${n} ${m}\n${s(n)}\n${s(m)}`;
    },
  }),
];

// ============================ Strings (7) ============================
const strings = [
  problem({
    title: 'Reverse the words',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a sentence, print its words in reverse order, separated by single spaces. The input may have extra spaces between or around words.',
    inputFormat: 'One line: the sentence.',
    outputFormat: 'The words in reverse order.',
    constraints: '1 ≤ length ≤ 10^4, at least one word',
    tests: [
      { input: 'I love coding', expectedOutput: 'coding love I' },
      { input: '  hello   world  ', expectedOutput: 'world hello' },
      { input: 'single', expectedOutput: 'single' },
      { input: 'a b c d', expectedOutput: 'd c b a' },
    ],
    explanation: 'Split on runs of whitespace, drop empty pieces, reverse the list and join with one space. The trap is extra spaces: splitting on a single space leaves empty "words". O(n).',
    solve: (input) => input.split(/\s+/).filter(Boolean).reverse().join(' '),
    brute: (input) => {
      const words = []; let cur = '';
      for (const c of input) { if (c === ' ' || c === '\n') { if (cur) words.unshift(cur); cur = ''; } else cur += c; }
      if (cur) words.unshift(cur);
      return words.join(' ');
    },
    randomInput: () => Array.from({ length: rand(1, 5) }, () => ' '.repeat(rand(0, 2)) + randWord(rand(1, 3))).join(' '),
  }),
  problem({
    title: 'Count vowels and consonants',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Count the vowels (a, e, i, o, u, in either case) and the consonants (all other English letters) in a line of text. Digits, spaces and punctuation are neither.',
    inputFormat: 'One line of text.',
    outputFormat: 'Two integers: vowels and consonants, separated by a space.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: 'Hello World', expectedOutput: '3 7' },
      { input: 'AEIOU aeiou', expectedOutput: '10 0' },
      { input: '123 !!', expectedOutput: '0 0' },
      { input: 'Rhythm', expectedOutput: '0 6' },
    ],
    explanation: 'Lowercase each character. If it is one of a, e, i, o, u, count a vowel; else if it is a letter a–z, count a consonant; ignore everything else. The common mistake is counting every non-vowel as a consonant, including spaces and digits. O(n).',
    solve: (input) => {
      let v = 0, c = 0;
      for (const ch of input.toLowerCase()) { if ('aeiou'.includes(ch)) v++; else if (ch >= 'a' && ch <= 'z') c++; }
      return `${v} ${c}`;
    },
    brute: (input) => `${(input.match(/[aeiou]/gi) || []).length} ${(input.match(/[b-df-hj-np-tv-z]/gi) || []).length}`,
    randomInput: () => Array.from({ length: rand(1, 12) }, () => 'aEbZ 1!yU'[rand(0, 8)]).join(''),
  }),
  problem({
    title: 'Anagram check',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Two strings are anagrams if one can be rearranged into the other. Print YES if the two lowercase strings are anagrams, otherwise NO.',
    inputFormat: 'Two lines, one string each.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ length ≤ 10^5, lowercase letters only',
    tests: [
      { input: 'listen\nsilent', expectedOutput: 'YES' },
      { input: 'rat\ncar', expectedOutput: 'NO' },
      { input: 'a\naa', expectedOutput: 'NO' },
      { input: 'aabbcc\nabcabc', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Count each letter in the first string (an array of 26 counters), subtract the counts for the second, and check every counter is back to zero. O(n). Sorting both strings also works in O(n log n). Check the lengths first: different lengths can never be anagrams.',
    solve: (input) => {
      const [a, b] = lines(input); if (a.length !== b.length) return 'NO';
      const cnt = new Array(26).fill(0);
      for (let i = 0; i < a.length; i++) { cnt[a.charCodeAt(i) - 97]++; cnt[b.charCodeAt(i) - 97]--; }
      return cnt.every((x) => x === 0) ? 'YES' : 'NO';
    },
    brute: (input) => { const [a, b] = lines(input); const s = (x) => [...x].sort().join(''); return s(a) === s(b) ? 'YES' : 'NO'; },
    randomInput: () => `${randWord(rand(1, 5))}\n${randWord(rand(1, 5))}`,
  }),
  problem({
    title: 'First non-repeating character',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the first character in the string that appears exactly once. If every character repeats, print -1.',
    inputFormat: 'One line: a lowercase string.',
    outputFormat: 'A single character, or -1.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: 'leetcode', expectedOutput: 'l' },
      { input: 'loveleetcode', expectedOutput: 'v' },
      { input: 'aabb', expectedOutput: '-1' },
      { input: 'z', expectedOutput: 'z' },
    ],
    exampleCount: 2,
    explanation: 'Two passes: count every character, then walk the string again and return the first one whose count is 1. O(n). Checking each character against the whole string instead is O(n²), too slow for 10^5.',
    solve: (input) => {
      const s = input.trim(); const cnt = {};
      for (const c of s) cnt[c] = (cnt[c] || 0) + 1;
      for (const c of s) if (cnt[c] === 1) return c;
      return '-1';
    },
    brute: (input) => { const s = input.trim(); for (let i = 0; i < s.length; i++) if (s.indexOf(s[i]) === s.lastIndexOf(s[i])) return s[i]; return '-1'; },
    randomInput: () => randWord(rand(1, 8), 'abcd'),
  }),
  problem({
    title: 'String compression',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Compress a string by replacing each run of the same character with the character followed by the run length. For example, aabccc becomes a2b1c3.',
    inputFormat: 'One line: a lowercase string.',
    outputFormat: 'The compressed string.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: 'aabccc', expectedOutput: 'a2b1c3' },
      { input: 'abc', expectedOutput: 'a1b1c1' },
      { input: 'aaaaaaaaaaaa', expectedOutput: 'a12' },
      { input: 'zzzyz', expectedOutput: 'z3y1z1' },
    ],
    exampleCount: 2,
    explanation: 'Walk through the string counting how long the current run is; when the character changes (or the string ends), append the character and its count. Watch for two traps: counts can have more than one digit (a12), and the same letter can appear in separate runs (z3y1z1). O(n).',
    solve: (input) => {
      const s = input.trim(); let out = '';
      for (let i = 0; i < s.length;) { let j = i; while (j < s.length && s[j] === s[i]) j++; out += s[i] + (j - i); i = j; }
      return out;
    },
    brute: (input) => input.trim().replace(/(.)\1*/g, (run) => run[0] + run.length),
    randomInput: () => randWord(rand(1, 14), 'ab'),
  }),
  problem({
    title: 'Longest common prefix',
    topic: 'Strings', companyTier: 'B', companyTags: MID,
    statement: 'Print the longest prefix shared by all the given words. If they share no common prefix, print -1.',
    inputFormat: 'First line: n. Next n lines: one word each.',
    outputFormat: 'The common prefix, or -1.',
    constraints: '1 ≤ n ≤ 10^4, 1 ≤ word length ≤ 200, lowercase letters',
    tests: [
      { input: '3\nflower\nflow\nflight', expectedOutput: 'fl' },
      { input: '3\ndog\nracecar\ncar', expectedOutput: '-1' },
      { input: '1\nalone', expectedOutput: 'alone' },
      { input: '2\nab\nabc', expectedOutput: 'ab' },
    ],
    exampleCount: 2,
    explanation: 'Start with the first word as the prefix and shorten it until every other word starts with it. Equivalently, compare characters column by column and stop at the first mismatch or at the end of the shortest word. O(total characters).',
    solve: (input) => {
      const l = lines(input); const words = l.slice(1, Number(l[0]) + 1); let p = words[0];
      for (const w of words) while (!w.startsWith(p)) p = p.slice(0, -1);
      return p || '-1';
    },
    brute: (input) => {
      const l = lines(input); const words = l.slice(1, Number(l[0]) + 1); let best = '';
      for (let k = 1; k <= words[0].length; k++) { const pre = words[0].slice(0, k); if (words.every((w) => w.slice(0, k) === pre)) best = pre; }
      return best || '-1';
    },
    randomInput: () => { const n = rand(1, 4); return `${n}\n${Array.from({ length: n }, () => randWord(rand(1, 4), 'ab')).join('\n')}`; },
  }),
  problem({
    title: 'Rotation check',
    topic: 'Strings', companyTier: 'B', companyTags: MID,
    statement: 'A rotation moves some characters from the front of a string to the back: "cdeab" is a rotation of "abcde". Print YES if the second string is a rotation of the first, otherwise NO.',
    inputFormat: 'Two lines, one string each.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ length ≤ 10^5, lowercase letters',
    tests: [
      { input: 'abcde\ncdeab', expectedOutput: 'YES' },
      { input: 'abcde\nabced', expectedOutput: 'NO' },
      { input: 'aa\naaa', expectedOutput: 'NO' },
      { input: 'abc\nabc', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Every rotation of s appears inside s + s. So the answer is YES exactly when the lengths match and t is a substring of s + s. The length check matters: "aa" + "aa" contains "aaa", but "aaa" is not a rotation of "aa".',
    solve: (input) => { const [s, t] = lines(input); return s.length === t.length && (s + s).includes(t) ? 'YES' : 'NO'; },
    brute: (input) => {
      const [s, t] = lines(input);
      for (let k = 0; k < s.length; k++) if (s.slice(k) + s.slice(0, k) === t) return 'YES';
      return 'NO';
    },
    randomInput: () => `${randWord(rand(1, 5), 'ab')}\n${randWord(rand(1, 5), 'ab')}`,
  }),
];

// ============================ Hashing (5) ============================
const hashing = [
  problem({
    title: 'Count distinct values',
    topic: 'Hashing', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print how many different values appear in the array.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, −10^9 ≤ value ≤ 10^9',
    tests: [
      { input: '7\n1 2 2 3 3 3 4', expectedOutput: '4' },
      { input: '1\n5', expectedOutput: '1' },
      { input: '5\n-1 -1 -1 -1 -1', expectedOutput: '1' },
      { input: '6\n1 2 3 4 5 6', expectedOutput: '6' },
    ],
    explanation: 'Put every value into a hash set and print its size. O(n) on average. Sorting and counting the changes between neighbours also works in O(n log n).',
    solve: (input) => String(new Set(nums(lines(input)[1])).size),
    brute: (input) => { const a = nums(lines(input)[1]).sort((x, y) => x - y); let c = 0; a.forEach((x, i) => { if (i === 0 || x !== a[i - 1]) c++; }); return String(c); },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -3, 3).join(' ')}`; },
  }),
  problem({
    title: 'Frequency of each value',
    topic: 'Hashing', companyTier: 'A', companyTags: SERVICE,
    statement: 'For each distinct value, print the value and how many times it appears, in the order each value first appears in the array.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One line per distinct value: the value and its count.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '7\n10 20 10 5 20 10 7', expectedOutput: '10 3\n20 2\n5 1\n7 1' },
      { input: '1\n4', expectedOutput: '4 1' },
      { input: '3\n2 2 2', expectedOutput: '2 3' },
      { input: '4\n-1 0 -1 0', expectedOutput: '-1 2\n0 2' },
    ],
    explanation: 'Count with a hash map, and remember the order in which values first appear (a separate list, or a map that keeps insertion order). Then print each value with its count. O(n). Printing in sorted order instead of first-appearance order is the usual slip.',
    solve: (input) => {
      const m = new Map(); for (const x of nums(lines(input)[1])) m.set(x, (m.get(x) || 0) + 1);
      return [...m].map(([k, v]) => `${k} ${v}`).join('\n');
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const out = [];
      a.forEach((x, i) => { if (a.indexOf(x) === i) out.push(`${x} ${a.filter((y) => y === x).length}`); });
      return out.join('\n');
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, -2, 3).join(' ')}`; },
  }),
  problem({
    title: 'Subarrays with sum k',
    topic: 'Hashing', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Count the contiguous subarrays whose elements add up to exactly k. Elements can be negative or zero.',
    inputFormat: 'First line: n and k. Second line: n integers.',
    outputFormat: 'One integer: the number of subarrays.',
    constraints: '1 ≤ n ≤ 10^5, −1000 ≤ value ≤ 1000, −10^7 ≤ k ≤ 10^7',
    tests: [
      { input: '3 2\n1 1 1', expectedOutput: '2' },
      { input: '3 3\n1 2 3', expectedOutput: '2' },
      { input: '5 0\n0 0 0 0 0', expectedOutput: '15' },
      { input: '4 -1\n1 -1 -1 1', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'A subarray from i+1 to j sums to k when prefix[j] − prefix[i] = k. Walk through the array keeping a running prefix sum and a hash map of how many times each prefix sum has appeared (starting with 0 seen once); at each step add map[prefix − k] to the answer. O(n). Sliding window does not work here because values can be negative.',
    solve: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const seen = new Map([[0, 1]]); let pre = 0, count = 0;
      for (const x of nums(l[1])) { pre += x; count += seen.get(pre - k) || 0; seen.set(pre, (seen.get(pre) || 0) + 1); }
      return String(count);
    },
    brute: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const a = nums(l[1]); let c = 0;
      for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; if (s === k) c++; } }
      return String(c);
    },
    randomInput: () => { const n = rand(1, 9); return `${n} ${rand(-2, 3)}\n${randArray(n, -2, 2).join(' ')}`; },
  }),
  problem({
    title: 'Longest consecutive sequence',
    topic: 'Hashing', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Given an unsorted array, find the length of the longest run of consecutive integers that all appear in it (like 1, 2, 3, 4), in any order. Aim for O(n).',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, −10^9 ≤ value ≤ 10^9',
    tests: [
      { input: '6\n100 4 200 1 3 2', expectedOutput: '4' },
      { input: '10\n0 3 7 2 5 8 4 6 0 1', expectedOutput: '9' },
      { input: '1\n5', expectedOutput: '1' },
      { input: '4\n1 2 2 3', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Put every value in a hash set. A value starts a run only if value − 1 is not in the set; from each such start, count upward while value + 1 exists. Each value is visited at most twice, so this is O(n). Sorting first is simpler but O(n log n); remember to skip duplicates either way.',
    solve: (input) => {
      const s = new Set(nums(lines(input)[1])); let best = 0;
      for (const x of s) if (!s.has(x - 1)) { let y = x; while (s.has(y + 1)) y++; best = Math.max(best, y - x + 1); }
      return String(best);
    },
    brute: (input) => {
      const a = [...new Set(nums(lines(input)[1]))].sort((x, y) => x - y); let best = 1, cur = 1;
      for (let i = 1; i < a.length; i++) { cur = a[i] === a[i - 1] + 1 ? cur + 1 : 1; best = Math.max(best, cur); }
      return String(best);
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -4, 8).join(' ')}`; },
  }),
  problem({
    title: 'Group anagrams',
    topic: 'Hashing', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Group the words that are anagrams of each other. Print each group on its own line with its words in alphabetical order (duplicates kept), and order the groups by their first word.',
    inputFormat: 'First line: n. Next n lines: one lowercase word each.',
    outputFormat: 'One line per group, words separated by spaces.',
    constraints: '1 ≤ n ≤ 10^4, 1 ≤ word length ≤ 100',
    tests: [
      { input: '6\neat\ntea\ntan\nate\nnat\nbat', expectedOutput: 'ate eat tea\nbat\nnat tan' },
      { input: '1\na', expectedOutput: 'a' },
      { input: '3\nabc\nbca\nxyz', expectedOutput: 'abc bca\nxyz' },
      { input: '4\nab\nba\nab\ncd', expectedOutput: 'ab ab ba\ncd' },
    ],
    exampleCount: 1,
    explanation: 'Anagrams share the same letters, so sort each word\'s letters to get a key ("eat" → "aet") and use a hash map from key to list of words. Then sort each group, and sort the groups by their first word as required. O(n · k log k) for words of length k.',
    solve: (input) => {
      const l = lines(input); const m = new Map();
      for (const w of l.slice(1, Number(l[0]) + 1)) { const key = [...w].sort().join(''); if (!m.has(key)) m.set(key, []); m.get(key).push(w); }
      return [...m.values()].map((g) => g.sort()).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((g) => g.join(' ')).join('\n');
    },
    brute: (input) => {
      const l = lines(input); const words = l.slice(1, Number(l[0]) + 1); const used = new Array(words.length).fill(false); const groups = [];
      const same = (a, b) => a.length === b.length && [...a].every((c) => [...a].filter((x) => x === c).length === [...b].filter((x) => x === c).length);
      words.forEach((w, i) => {
        if (used[i]) return; const g = [];
        words.forEach((v, j) => { if (!used[j] && same(w, v)) { used[j] = true; g.push(v); } });
        groups.push(g.sort());
      });
      return groups.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((g) => g.join(' ')).join('\n');
    },
    randomInput: () => { const n = rand(1, 6); return `${n}\n${Array.from({ length: n }, () => randWord(rand(1, 3), 'abc')).join('\n')}`; },
  }),
];

// ============================ Two pointers (4) ============================
const twoPointers = [
  problem({
    title: 'Pair sum in a sorted array',
    topic: 'Two Pointers', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a sorted array and a target, print YES if two elements at different positions add up to the target, otherwise NO.',
    inputFormat: 'First line: n and target. Second line: n integers in non-decreasing order.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5, −10^9 ≤ values, target ≤ 10^9',
    tests: [
      { input: '5 9\n1 2 4 7 11', expectedOutput: 'YES' },
      { input: '4 100\n1 2 3 4', expectedOutput: 'NO' },
      { input: '2 4\n2 2', expectedOutput: 'YES' },
      { input: '1 2\n1', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'Start one pointer at each end. If the sum is too small, move the left pointer right; if too large, move the right pointer left; stop when they meet. Sortedness guarantees no pair is skipped. O(n) time, O(1) space.',
    solve: (input) => {
      const l = lines(input); const [, t] = nums(l[0]); const a = nums(l[1]); let i = 0, j = a.length - 1;
      while (i < j) { const s = a[i] + a[j]; if (s === t) return 'YES'; if (s < t) i++; else j--; }
      return 'NO';
    },
    brute: (input) => {
      const l = lines(input); const [, t] = nums(l[0]); const a = nums(l[1]);
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === t) return 'YES';
      return 'NO';
    },
    randomInput: () => { const n = rand(1, 8); return `${n} ${rand(-4, 12)}\n${randArray(n, -3, 7).sort((x, y) => x - y).join(' ')}`; },
  }),
  problem({
    title: 'Remove duplicates from a sorted array',
    topic: 'Two Pointers', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a sorted array, print each distinct value once, in order.',
    inputFormat: 'First line: n. Second line: n integers in non-decreasing order.',
    outputFormat: 'The distinct values, space-separated.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '6\n1 1 2 2 2 3', expectedOutput: '1 2 3' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '4\n5 5 5 5', expectedOutput: '5' },
      { input: '5\n-3 -1 0 0 4', expectedOutput: '-3 -1 0 4' },
    ],
    explanation: 'Because the array is sorted, duplicates sit next to each other. Keep a write pointer and copy a value only when it differs from the last value written. O(n) time and in place, with no hash set needed.',
    solve: (input) => {
      const a = nums(lines(input)[1]); let w = 1;
      for (let r = 1; r < a.length; r++) if (a[r] !== a[w - 1]) a[w++] = a[r];
      return a.slice(0, w).join(' ');
    },
    brute: (input) => [...new Set(nums(lines(input)[1]))].join(' '),
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -3, 3).sort((x, y) => x - y).join(' ')}`; },
  }),
  problem({
    title: 'Container with most water',
    topic: 'Two Pointers', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'You are given n vertical lines; line i has height h[i] and sits at position i. Choose two lines that, with the x-axis, hold the most water. Water held = (distance between the lines) × (height of the shorter line). Print the maximum.',
    inputFormat: 'First line: n. Second line: n heights.',
    outputFormat: 'One integer.',
    constraints: '2 ≤ n ≤ 10^5, 0 ≤ h[i] ≤ 10^4',
    tests: [
      { input: '9\n1 8 6 2 5 4 8 3 7', expectedOutput: '49' },
      { input: '2\n1 1', expectedOutput: '1' },
      { input: '3\n4 3 2', expectedOutput: '4' },
      { input: '5\n1 2 4 3 1', expectedOutput: '4' },
    ],
    exampleCount: 1,
    explanation: 'Start with the widest pair (both ends). The shorter line limits the area, and moving the taller line inward can only shrink the width without raising that limit, so always move the shorter one. Track the best area as you go. O(n) instead of checking all O(n²) pairs.',
    solve: (input) => {
      const h = nums(lines(input)[1]); let i = 0, j = h.length - 1, best = 0;
      while (i < j) { best = Math.max(best, (j - i) * Math.min(h[i], h[j])); if (h[i] < h[j]) i++; else j--; }
      return String(best);
    },
    brute: (input) => {
      const h = nums(lines(input)[1]); let best = 0;
      for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) best = Math.max(best, (j - i) * Math.min(h[i], h[j]));
      return String(best);
    },
    randomInput: () => { const n = rand(2, 9); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Triplets that sum to zero',
    topic: 'Two Pointers', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Count the unique triplets of values (a, b, c) from three different positions in the array with a + b + c = 0. Triplets with the same three values count once.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer: the number of unique triplets.',
    constraints: '3 ≤ n ≤ 3000, −10^5 ≤ value ≤ 10^5',
    tests: [
      { input: '6\n-1 0 1 2 -1 -4', expectedOutput: '2' },
      { input: '3\n0 0 0', expectedOutput: '1' },
      { input: '3\n0 1 1', expectedOutput: '0' },
      { input: '5\n-2 0 1 1 2', expectedOutput: '2' },
    ],
    exampleCount: 1,
    explanation: 'Sort the array. Fix the first value at index i (skipping repeats of the same value), then use two pointers on the rest to find pairs summing to −a[i]. After each match, move both pointers past repeated values so each triplet is counted once. O(n²). Handling duplicates is the whole difficulty.',
    solve: (input) => {
      const a = nums(lines(input)[1]).sort((x, y) => x - y); let c = 0;
      for (let i = 0; i < a.length - 2; i++) {
        if (i > 0 && a[i] === a[i - 1]) continue;
        let l = i + 1, r = a.length - 1;
        while (l < r) {
          const s = a[i] + a[l] + a[r];
          if (s === 0) { c++; l++; r--; while (l < r && a[l] === a[l - 1]) l++; while (l < r && a[r] === a[r + 1]) r--; } else if (s < 0) l++; else r--;
        }
      }
      return String(c);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const seen = new Set();
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) for (let k = j + 1; k < a.length; k++) {
        if (a[i] + a[j] + a[k] === 0) seen.add([a[i], a[j], a[k]].sort((x, y) => x - y).join(','));
      }
      return String(seen.size);
    },
    randomInput: () => { const n = rand(3, 9); return `${n}\n${randArray(n, -4, 4).join(' ')}`; },
  }),
];

// ============================ Stack (4) ============================
const stack = [
  problem({
    title: 'Next greater element',
    topic: 'Stack', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'For each element, print the first element to its right that is strictly greater. If there is none, print -1 for that position.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'n space-separated integers.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '4\n4 5 2 25', expectedOutput: '5 25 25 -1' },
      { input: '4\n13 7 6 12', expectedOutput: '-1 12 12 -1' },
      { input: '1\n3', expectedOutput: '-1' },
      { input: '3\n2 2 2', expectedOutput: '-1 -1 -1' },
    ],
    exampleCount: 2,
    explanation: 'Use a monotonic stack of indices still waiting for an answer. For each new element, pop every waiting index whose value is smaller; the new element is their answer. Then push the new index. Each index is pushed and popped once, so this is O(n) instead of O(n²).',
    solve: (input) => {
      const a = nums(lines(input)[1]); const res = new Array(a.length).fill(-1); const st = [];
      for (let i = 0; i < a.length; i++) { while (st.length && a[st[st.length - 1]] < a[i]) res[st.pop()] = a[i]; st.push(i); }
      return res.join(' ');
    },
    brute: (input) => {
      const a = nums(lines(input)[1]);
      return a.map((x, i) => { const f = a.slice(i + 1).find((y) => y > x); return f === undefined ? -1 : f; }).join(' ');
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 6).join(' ')}`; },
  }),
  problem({
    title: 'Evaluate a postfix expression',
    topic: 'Stack', companyTier: 'A', companyTags: SERVICE,
    statement: 'Evaluate an expression written in postfix (reverse Polish) notation. Tokens are separated by spaces: integers (possibly negative) and the operators + - * /. Division is integer division rounding toward zero.',
    inputFormat: 'One line: the expression.',
    outputFormat: 'One integer: the result.',
    constraints: 'At most 10^4 tokens; the expression is valid; no division by zero; all intermediate values fit in a 32-bit integer',
    tests: [
      { input: '2 3 1 * + 9 -', expectedOutput: '-4' },
      { input: '100 200 + 2 / 5 * 7 +', expectedOutput: '757' },
      { input: '4 13 5 / +', expectedOutput: '6' },
      { input: '7 -3 /', expectedOutput: '-2' },
    ],
    exampleCount: 2,
    explanation: 'Push numbers onto a stack. For an operator, pop the right operand first, then the left, apply the operator and push the result. At the end the stack holds the answer. Two traps: popping the operands in the wrong order (which matters for − and /), and treating "-3" as an operator instead of a negative number. O(n).',
    solve: (input) => {
      const st = [];
      for (const t of input.trim().split(/\s+/)) {
        if (/^-?\d+$/.test(t)) { st.push(Number(t)); continue; }
        const b = st.pop(), a = st.pop();
        st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : Math.trunc(a / b));
      }
      return String(st[0]);
    },
    brute: (input) => {
      // Repeatedly collapse the first "number number operator" group.
      let toks = input.trim().split(/\s+/);
      while (toks.length > 1) {
        const i = toks.findIndex((t) => !/^-?\d+$/.test(t));
        const a = Number(toks[i - 2]), b = Number(toks[i - 1]), op = toks[i];
        const v = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : Math.trunc(a / b);
        toks = [...toks.slice(0, i - 2), String(v), ...toks.slice(i + 1)];
      }
      return String(Number(toks[0]));
    },
    randomInput: () => {
      const build = (d) => {
        if (d === 0 || Math.random() < 0.3) return [String(rand(-9, 9) || 1)];
        return [...build(d - 1), ...build(d - 1), '+-*'[rand(0, 2)]];
      };
      return build(3).join(' ');
    },
  }),
  problem({
    title: 'Stack with minimum',
    topic: 'Stack', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Process a list of stack operations: "push x" adds x, "pop" removes the top element (ignore it if the stack is empty), and "min" prints the smallest element currently in the stack, or EMPTY if the stack is empty. Every operation must take O(1) time.',
    inputFormat: 'First line: q. Next q lines: one operation each.',
    outputFormat: 'One line for each "min" operation.',
    constraints: '1 ≤ q ≤ 10^5, −10^9 ≤ x ≤ 10^9',
    tests: [
      { input: '6\npush 5\npush 3\nmin\npop\nmin\npop', expectedOutput: '3\n5' },
      { input: '3\nmin\npush 1\nmin', expectedOutput: 'EMPTY\n1' },
      { input: '5\npush 2\npush 2\npop\nmin\npop', expectedOutput: '2' },
      { input: '4\npush -1\npush 4\npush -7\nmin', expectedOutput: '-7' },
    ],
    exampleCount: 1,
    explanation: 'Alongside the main stack, keep a second stack where each entry is the minimum of everything at or below that level. Push min(x, current min) with each push, and pop both stacks together. The top of the second stack is always the current minimum, so every operation is O(1). Scanning the stack on each "min" would be O(n).',
    solve: (input) => {
      const l = lines(input); const st = [], mins = [], out = [];
      for (const op of l.slice(1, Number(l[0]) + 1)) {
        if (op.startsWith('push')) { const x = Number(op.split(' ')[1]); st.push(x); mins.push(mins.length ? Math.min(x, mins[mins.length - 1]) : x); }
        else if (op === 'pop') { if (st.length) { st.pop(); mins.pop(); } }
        else out.push(mins.length ? mins[mins.length - 1] : 'EMPTY');
      }
      return out.join('\n');
    },
    brute: (input) => {
      const l = lines(input); const st = [], out = [];
      for (const op of l.slice(1, Number(l[0]) + 1)) {
        if (op.startsWith('push')) st.push(Number(op.split(' ')[1]));
        else if (op === 'pop') st.pop();
        else out.push(st.length ? Math.min(...st) : 'EMPTY');
      }
      return out.join('\n');
    },
    randomInput: () => {
      const q = rand(2, 10);
      const ops = Array.from({ length: q - 1 }, () => { const k = rand(0, 2); return k === 0 ? `push ${rand(-5, 5)}` : k === 1 ? 'pop' : 'min'; });
      return `${q}\n${[...ops, 'min'].join('\n')}`;
    },
  }),
  problem({
    title: 'Days until a warmer day',
    topic: 'Stack', companyTier: 'B', companyTags: MID_PRODUCT,
    statement: 'Given daily temperatures, print for each day how many days you must wait for a strictly warmer temperature. Print 0 if no warmer day comes.',
    inputFormat: 'First line: n. Second line: n temperatures.',
    outputFormat: 'n space-separated integers.',
    constraints: '1 ≤ n ≤ 10^5, 30 ≤ temperature ≤ 100',
    tests: [
      { input: '8\n73 74 75 71 69 72 76 73', expectedOutput: '1 1 4 2 1 1 0 0' },
      { input: '4\n30 40 50 60', expectedOutput: '1 1 1 0' },
      { input: '3\n30 60 90', expectedOutput: '1 1 0' },
      { input: '3\n90 80 70', expectedOutput: '0 0 0' },
    ],
    exampleCount: 1,
    explanation: 'This is "next greater element" asking for the distance instead of the value. Keep a stack of days still waiting; when a warmer day arrives, pop each cooler waiting day and record (today − that day). O(n), because each day enters and leaves the stack once.',
    solve: (input) => {
      const t = nums(lines(input)[1]); const res = new Array(t.length).fill(0); const st = [];
      for (let i = 0; i < t.length; i++) { while (st.length && t[st[st.length - 1]] < t[i]) { const d = st.pop(); res[d] = i - d; } st.push(i); }
      return res.join(' ');
    },
    brute: (input) => {
      const t = nums(lines(input)[1]);
      return t.map((x, i) => { for (let j = i + 1; j < t.length; j++) if (t[j] > x) return j - i; return 0; }).join(' ');
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 30, 40).join(' ')}`; },
  }),
];

module.exports = [...arrays, ...strings, ...hashing, ...twoPointers, ...stack];
