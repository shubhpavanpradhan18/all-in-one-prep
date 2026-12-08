// DSA problems pitched by tier, following the research:
//   Tier A (mass recruiters): arrays, strings, math and short real-life
//     scenarios, like TCS NQT advanced coding and Wipro/Cognizant coding.
//   Tier B: classic patterns asked in Infosys SP/DSE, TCS Digital and
//     Accenture's Advanced ASE track.
//   Tier C/D: hashing, sliding window, intervals, graphs, heaps and DP at the
//     level product companies such as Amazon test.
//
// Every problem uses stdin/stdout so automatic judging (Phase 2) can run
// the hidden tests. Each has:
//   solve(input)      reference solution, run against every test
//   tests             hand-written cases, including edge cases
//   brute/randomInput optional slow-but-obviously-correct solution, compared
//                     with solve() on random inputs by seed/verify.js

const TEMPLATE = `// Write your solution in any language you're comfortable with.
// Read the input exactly as described and print only the answer.
`;

function lines(input) { return input.trim().split('\n').map((l) => l.trim()); }
function nums(line) { return line.trim().split(/\s+/).filter(Boolean).map(Number); }
function rand(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
function randArray(n, lo, hi) { return Array.from({ length: n }, () => rand(lo, hi)); }

function problem({ title, statement, inputFormat, outputFormat, constraints, exampleCount = 1, ...rest }) {
  const examples = rest.tests.slice(0, exampleCount).map((t, i) =>
    `Example ${exampleCount > 1 ? i + 1 : ''}\nInput:\n${t.input}\nOutput:\n${t.expectedOutput}`.replace('Example \n', 'Example\n'));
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

const SERVICE = ['TCS', 'Wipro', 'Cognizant', 'Accenture', 'Capgemini'];

module.exports = [
  // ================= Tier A =================
  problem({
    title: 'Parking fee',
    topic: 'Scenario', companyTier: 'A', companyTags: SERVICE,
    statement: 'A mall parking lot charges ₹20 for the first 2 hours. After that it charges ₹10 for every additional hour or part of an hour. Given how many minutes a car was parked, print the fee.',
    inputFormat: 'One integer m: minutes parked.',
    outputFormat: 'One integer: the fee in rupees.',
    constraints: '1 ≤ m ≤ 1440',
    tests: [
      { input: '200', expectedOutput: '40' },
      { input: '45', expectedOutput: '20' },
      { input: '120', expectedOutput: '20' },
      { input: '121', expectedOutput: '30' },
      { input: '1440', expectedOutput: '240' },
    ],
    exampleCount: 2,
    explanation: 'Round the time up to whole hours: hours = ceil(m / 60). If hours ≤ 2 the fee is 20, otherwise 20 + 10 × (hours − 2). Watch the boundaries: exactly 120 minutes is still ₹20, but 121 minutes starts the third hour. Scenario problems like this mostly test careful reading and edge cases. O(1).',
    solve: (input) => { const m = Number(input.trim()); const h = Math.ceil(m / 60); return String(h <= 2 ? 20 : 20 + 10 * (h - 2)); },
    brute: (input) => { const m = Number(input.trim()); let fee = 20; for (let t = 121; t <= m; t += 60) fee += 10; return String(fee); },
    randomInput: () => String(rand(1, 1440)),
  }),
  problem({
    title: 'Second largest element',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given an array of integers, print the second largest distinct value. If it does not exist (all values are equal), print -1.',
    inputFormat: 'First line: n. Second line: n space-separated integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, −10^9 ≤ value ≤ 10^9',
    tests: [
      { input: '5\n10 20 4 45 99', expectedOutput: '45' },
      { input: '3\n7 7 7', expectedOutput: '-1' },
      { input: '2\n1 2', expectedOutput: '1' },
      { input: '6\n-1 -5 -1 -3 -2 -5', expectedOutput: '-2' },
      { input: '1\n42', expectedOutput: '-1' },
    ],
    explanation: 'Track the largest and second largest in one pass, updating second only for values strictly between them so duplicates of the maximum are ignored. Sorting also works but costs O(n log n); the single pass is O(n) and is what interviewers want.',
    solve: (input) => {
      const a = nums(lines(input)[1]);
      let first = -Infinity, second = -Infinity;
      for (const x of a) {
        if (x > first) { second = first; first = x; } else if (x < first && x > second) second = x;
      }
      return String(second === -Infinity ? -1 : second);
    },
    brute: (input) => { const d = [...new Set(nums(lines(input)[1]))].sort((x, y) => y - x); return String(d.length < 2 ? -1 : d[1]); },
    randomInput: () => { const n = rand(1, 8); return `${n}\n${randArray(n, -5, 5).join(' ')}`; },
  }),
  problem({
    title: 'Digital root',
    topic: 'Math', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a non-negative number N, repeatedly replace it with the sum of its digits until a single digit remains. Print that digit.',
    inputFormat: 'One line: N, which may have up to 1000 digits.',
    outputFormat: 'One digit.',
    constraints: 'N has 1 to 1000 digits and no leading zeros (except N = 0).',
    tests: [
      { input: '9875', expectedOutput: '2' },
      { input: '0', expectedOutput: '0' },
      { input: '999999999999', expectedOutput: '9' },
      { input: '10', expectedOutput: '1' },
      { input: '123456789123456789123456789', expectedOutput: '9' },
    ],
    explanation: 'Because N can have 1,000 digits, treat it as a string, not an int: that\'s the trap. Sum the digits, then keep summing until one digit is left. A shortcut: for N > 0 the answer is 1 + (N − 1) mod 9, computed from the digit sum. O(number of digits).',
    solve: (input) => {
      let s = input.trim();
      while (s.length > 1) s = String([...s].reduce((acc, c) => acc + Number(c), 0));
      return s;
    },
    brute: (input) => { const n = BigInt(input.trim()); return n === 0n ? '0' : String(1n + ((n - 1n) % 9n)); },
    randomInput: () => String(rand(0, 1e9)),
  }),
  problem({
    title: 'Palindrome sentence',
    topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a sentence, check whether it reads the same forwards and backwards when you ignore case and keep only letters and digits. Print YES or NO.',
    inputFormat: 'One line: the sentence.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: 'A man, a plan, a canal: Panama', expectedOutput: 'YES' },
      { input: 'race a car', expectedOutput: 'NO' },
      { input: 'Was it a car or a cat I saw?', expectedOutput: 'YES' },
      { input: '12321', expectedOutput: 'YES' },
      { input: 'ab', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'Use two pointers from both ends, skipping characters that are not letters or digits and comparing in lowercase. This avoids building a cleaned copy: O(n) time, O(1) extra space.',
    solve: (input) => {
      const s = input.replace(/\n$/, '');
      let i = 0, j = s.length - 1;
      const ok = (c) => /[a-z0-9]/i.test(c);
      while (i < j) {
        if (!ok(s[i])) { i++; continue; }
        if (!ok(s[j])) { j--; continue; }
        if (s[i].toLowerCase() !== s[j].toLowerCase()) return 'NO';
        i++; j--;
      }
      return 'YES';
    },
    brute: (input) => { const c = input.toLowerCase().replace(/[^a-z0-9]/g, ''); return c === [...c].reverse().join('') ? 'YES' : 'NO'; },
    randomInput: () => Array.from({ length: rand(1, 7) }, () => 'aAb ,1'[rand(0, 5)]).join(''),
  }),
  problem({
    title: 'Missing roll number',
    topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    statement: 'A class has roll numbers 1 to n, but one student\'s roll number is missing from the attendance list. Given the n − 1 roll numbers present, in any order, print the missing one.',
    inputFormat: 'First line: n. Second line: n − 1 space-separated integers.',
    outputFormat: 'The missing roll number.',
    constraints: '2 ≤ n ≤ 10^6',
    tests: [
      { input: '5\n1 2 4 5', expectedOutput: '3' },
      { input: '2\n2', expectedOutput: '1' },
      { input: '6\n6 5 4 3 2', expectedOutput: '1' },
      { input: '4\n1 2 3', expectedOutput: '4' },
    ],
    explanation: 'The sum 1 + 2 + … + n is n(n + 1)/2. Subtract the sum of the numbers given; the difference is the missing one. O(n) time, O(1) space. XOR of all numbers works too and avoids overflow in C or Java.',
    solve: (input) => { const l = lines(input); const n = Number(l[0]); const s = (l[1] ? nums(l[1]) : []).reduce((a, b) => a + b, 0); return String((n * (n + 1)) / 2 - s); },
    brute: (input) => { const l = lines(input); const n = Number(l[0]); const have = new Set(l[1] ? nums(l[1]) : []); for (let i = 1; i <= n; i++) if (!have.has(i)) return String(i); return '?'; },
    randomInput: () => {
      const n = rand(2, 9); const miss = rand(1, n);
      const a = []; for (let i = 1; i <= n; i++) if (i !== miss) a.push(i);
      a.sort(() => Math.random() - 0.5);
      return `${n}\n${a.join(' ')}`;
    },
  }),

  // ================= Tier B =================
  problem({
    title: 'Maximum subarray sum',
    topic: 'Arrays', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Accenture', 'Capgemini'],
    statement: 'Given an array of integers (which may be negative), find the largest possible sum of a non-empty contiguous subarray.',
    inputFormat: 'First line: n. Second line: n space-separated integers.',
    outputFormat: 'One integer: the maximum sum.',
    constraints: '1 ≤ n ≤ 10^5, −10^4 ≤ value ≤ 10^4',
    tests: [
      { input: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { input: '3\n-3 -1 -2', expectedOutput: '-1' },
      { input: '1\n5', expectedOutput: '5' },
      { input: '5\n2 -1 2 -1 2', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: "Kadane's algorithm: keep the best sum of a subarray ending at the current index, either extending the previous one or starting fresh: cur = max(x, cur + x). Track the overall best. Starting best at the first element (not 0) handles all-negative arrays. O(n).",
    solve: (input) => {
      const a = nums(lines(input)[1]);
      let cur = a[0], best = a[0];
      for (let i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }
      return String(best);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); let best = -Infinity;
      for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; best = Math.max(best, s); } }
      return String(best);
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -10, 10).join(' ')}`; },
  }),
  problem({
    title: 'Balanced brackets',
    topic: 'Stack', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Accenture', 'Cognizant'],
    statement: 'Given a string containing only the characters ( ) [ ] { }, print YES if every bracket is closed by the same type of bracket in the correct order, otherwise NO.',
    inputFormat: 'One line: the string.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: '{[()]}', expectedOutput: 'YES' },
      { input: '([)]', expectedOutput: 'NO' },
      { input: '((', expectedOutput: 'NO' },
      { input: '())', expectedOutput: 'NO' },
      { input: '()[]{}', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Push opening brackets onto a stack. For a closing bracket, the stack top must be its matching opener; otherwise answer NO. At the end the stack must be empty. O(n).',
    solve: (input) => {
      const pair = { ')': '(', ']': '[', '}': '{' }; const st = [];
      for (const c of input.trim()) {
        if ('([{'.includes(c)) st.push(c);
        else if (st.pop() !== pair[c]) return 'NO';
      }
      return st.length ? 'NO' : 'YES';
    },
    brute: (input) => {
      let s = input.trim(); let prev;
      do { prev = s; s = s.replace(/\(\)|\[\]|\{\}/g, ''); } while (s !== prev);
      return s.length ? 'NO' : 'YES';
    },
    randomInput: () => Array.from({ length: rand(1, 8) }, () => '()[]{}'[rand(0, 5)]).join(''),
  }),
  problem({
    title: 'Pair with target sum',
    topic: 'Hashing', companyTier: 'B', companyTags: ['Infosys', 'Accenture', 'Amazon'],
    statement: 'Given an array and a target, find two different positions i < j such that a[i] + a[j] = target. Exactly one such pair exists. Print i and j (0-based).',
    inputFormat: 'First line: n and target. Second line: n space-separated integers.',
    outputFormat: 'Two integers i and j separated by a space.',
    constraints: '2 ≤ n ≤ 10^5, −10^9 ≤ values, target ≤ 10^9',
    tests: [
      { input: '4 9\n2 7 11 15', expectedOutput: '0 1' },
      { input: '3 6\n3 2 4', expectedOutput: '1 2' },
      { input: '2 6\n3 3', expectedOutput: '0 1' },
      { input: '5 -8\n-1 -2 -3 -4 -5', expectedOutput: '2 4' },
    ],
    exampleCount: 2,
    explanation: 'Walk through the array keeping a hash map from value to index. For each a[j], check whether target − a[j] was seen earlier; if so, that index is i. One pass, O(n) time, instead of the O(n²) check of every pair.',
    solve: (input) => {
      const l = lines(input); const [, target] = nums(l[0]); const a = nums(l[1]); const seen = new Map();
      for (let j = 0; j < a.length; j++) {
        if (seen.has(target - a[j])) return `${seen.get(target - a[j])} ${j}`;
        if (!seen.has(a[j])) seen.set(a[j], j);
      }
      return '-1 -1';
    },
  }),
  problem({
    title: 'Rotate array',
    topic: 'Arrays', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Wipro', 'Capgemini'],
    statement: 'Rotate an array to the right by k steps and print the result.',
    inputFormat: 'First line: n and k. Second line: n space-separated integers.',
    outputFormat: 'n space-separated integers: the rotated array.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ k ≤ 10^9',
    tests: [
      { input: '7 3\n1 2 3 4 5 6 7', expectedOutput: '5 6 7 1 2 3 4' },
      { input: '3 4\n1 2 3', expectedOutput: '3 1 2' },
      { input: '1 100\n9', expectedOutput: '9' },
      { input: '4 0\n1 2 3 4', expectedOutput: '1 2 3 4' },
    ],
    exampleCount: 2,
    explanation: 'k can be far larger than n, so first take k = k mod n. The element at index i moves to (i + k) mod n. For O(1) extra space: reverse the whole array, then reverse the first k and the last n − k elements.',
    solve: (input) => {
      const l = lines(input); const [n, kk] = nums(l[0]); const a = nums(l[1]); const k = kk % n;
      return [...a.slice(n - k), ...a.slice(0, n - k)].join(' ');
    },
    brute: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const a = nums(l[1]);
      for (let s = 0; s < k; s++) a.unshift(a.pop()); // one step at a time, k times
      return a.join(' ');
    },
    randomInput: () => { const n = rand(1, 7); return `${n} ${rand(0, 20)}\n${randArray(n, 0, 9).join(' ')}`; },
  }),

  // ================= Tier C =================
  problem({
    title: 'Longest substring without repeating characters',
    topic: 'Sliding Window', companyTier: 'C', companyTags: ['Amazon'],
    statement: 'Given a string, find the length of the longest substring in which no character repeats.',
    inputFormat: 'One line: the string (no spaces).',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 10^5, lowercase letters and digits',
    tests: [
      { input: 'abcabcbb', expectedOutput: '3' },
      { input: 'bbbbb', expectedOutput: '1' },
      { input: 'pwwkew', expectedOutput: '3' },
      { input: 'abba', expectedOutput: '2' },
      { input: 'dvdf', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Sliding window: move the right end forward, and remember the last index of each character. When a character repeats inside the window, jump the left end past its previous position, but never move left backwards (the "abba" case). O(n).',
    solve: (input) => {
      const s = input.trim(); const last = new Map(); let left = 0, best = 0;
      for (let r = 0; r < s.length; r++) {
        if (last.has(s[r]) && last.get(s[r]) >= left) left = last.get(s[r]) + 1;
        last.set(s[r], r); best = Math.max(best, r - left + 1);
      }
      return String(best);
    },
    brute: (input) => {
      const s = input.trim(); let best = 0;
      for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) {
        if (new Set(s.slice(i, j + 1)).size === j - i + 1) best = Math.max(best, j - i + 1);
      }
      return String(best);
    },
    randomInput: () => Array.from({ length: rand(1, 10) }, () => 'abcd'[rand(0, 3)]).join(''),
  }),
  problem({
    title: 'Merge overlapping intervals',
    topic: 'Intervals', companyTier: 'C', companyTags: ['Amazon'],
    statement: 'Given a list of time intervals [start, end], merge all overlapping intervals (intervals that touch, like [1,4] and [4,5], also merge). Print the merged intervals in order of start time.',
    inputFormat: 'First line: n. Next n lines: start and end.',
    outputFormat: 'One merged interval per line: start and end.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start ≤ end ≤ 10^9',
    tests: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', expectedOutput: '1 6\n8 10\n15 18' },
      { input: '2\n1 4\n4 5', expectedOutput: '1 5' },
      { input: '3\n5 7\n1 2\n2 3', expectedOutput: '1 3\n5 7' },
      { input: '2\n1 10\n2 3', expectedOutput: '1 10' },
    ],
    exampleCount: 2,
    explanation: 'Sort by start time. Walk through the intervals: if the next one starts at or before the current end, extend the end to the larger of the two; otherwise output the current interval and start a new one. Sorting dominates: O(n log n).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]);
      const iv = l.slice(1, n + 1).map(nums).sort((a, b) => a[0] - b[0]);
      const out = [];
      for (const [s, e] of iv) {
        if (out.length && s <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], e);
        else out.push([s, e]);
      }
      return out.map((x) => x.join(' ')).join('\n');
    },
    brute: (input) => {
      // Mark every covered point on a small line, then read off the runs.
      const l = lines(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(nums);
      const covered = new Array(25).fill(false);
      for (const [s, e] of iv) for (let x = s * 2; x <= e * 2; x++) covered[x] = true;
      const out = []; let start = -1;
      for (let x = 0; x <= covered.length; x++) {
        if (covered[x] && start < 0) start = x;
        if (!covered[x] && start >= 0) { out.push(`${start / 2} ${(x - 1) / 2}`); start = -1; }
      }
      return out.join('\n');
    },
    randomInput: () => {
      const n = rand(1, 5);
      return `${n}\n${Array.from({ length: n }, () => { const s = rand(0, 9); return `${s} ${rand(s, 11)}`; }).join('\n')}`;
    },
  }),
  problem({
    title: 'Count islands',
    topic: 'Graphs', companyTier: 'C', companyTags: ['Amazon'],
    statement: 'A map is a grid of 1s (land) and 0s (water). An island is a group of land cells connected up, down, left or right. Count the islands.',
    inputFormat: 'First line: rows r and columns c. Next r lines: a string of c characters, each 0 or 1.',
    outputFormat: 'One integer: the number of islands.',
    constraints: '1 ≤ r, c ≤ 300',
    tests: [
      { input: '4 5\n11000\n11000\n00100\n00011', expectedOutput: '3' },
      { input: '1 1\n0', expectedOutput: '0' },
      { input: '3 3\n101\n010\n101', expectedOutput: '5' },
      { input: '2 3\n111\n101', expectedOutput: '1' },
    ],
    exampleCount: 1,
    explanation: 'Scan every cell. When you find unvisited land, count a new island and flood-fill (BFS or DFS) to mark all land connected to it. Each cell is visited once: O(r × c). On a 300 × 300 grid, deep recursion can overflow the stack, so an explicit queue or stack is safer.',
    solve: (input) => {
      const l = lines(input); const [r, c] = nums(l[0]); const g = l.slice(1, r + 1).map((row) => [...row]);
      let count = 0;
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
        if (g[i][j] !== '1') continue;
        count++; const stack = [[i, j]]; g[i][j] = '0';
        while (stack.length) {
          const [x, y] = stack.pop();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < r && ny < c && g[nx][ny] === '1') { g[nx][ny] = '0'; stack.push([nx, ny]); }
          }
        }
      }
      return String(count);
    },
    brute: (input) => {
      // Union-find: a different method, so agreement is meaningful.
      const l = lines(input); const [r, c] = nums(l[0]); const g = l.slice(1, r + 1);
      const parent = Array.from({ length: r * c }, (_, i) => i);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
        if (g[i][j] !== '1') continue;
        if (i + 1 < r && g[i + 1][j] === '1') parent[find(i * c + j)] = find((i + 1) * c + j);
        if (j + 1 < c && g[i][j + 1] === '1') parent[find(i * c + j)] = find(i * c + j + 1);
      }
      const roots = new Set();
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) if (g[i][j] === '1') roots.add(find(i * c + j));
      return String(roots.size);
    },
    randomInput: () => {
      const r = rand(1, 6), c = rand(1, 6);
      return `${r} ${c}\n${Array.from({ length: r }, () => Array.from({ length: c }, () => (Math.random() < 0.45 ? '1' : '0')).join('')).join('\n')}`;
    },
  }),
  problem({
    title: 'Top k frequent numbers',
    topic: 'Hashing', companyTier: 'C', companyTags: ['Amazon'],
    statement: 'Given an array, print the k most frequent values. Order them by frequency, highest first; if two values have the same frequency, print the smaller value first.',
    inputFormat: 'First line: n and k. Second line: n space-separated integers.',
    outputFormat: 'k space-separated integers.',
    constraints: '1 ≤ k ≤ number of distinct values ≤ n ≤ 10^5',
    tests: [
      { input: '6 2\n1 1 1 2 2 3', expectedOutput: '1 2' },
      { input: '1 1\n7', expectedOutput: '7' },
      { input: '6 2\n4 4 5 5 6 6', expectedOutput: '4 5' },
      { input: '7 3\n9 8 8 7 7 7 9', expectedOutput: '7 8 9' },
    ],
    exampleCount: 1,
    explanation: 'Count frequencies with a hash map, then pick the top k. Sorting the distinct values by (frequency desc, value asc) is O(n log n). A min-heap of size k gives O(n log k), and bucket sort by frequency gives O(n): good follow-ups to mention.',
    solve: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const freq = new Map();
      for (const x of nums(l[1])) freq.set(x, (freq.get(x) || 0) + 1);
      return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, k).map((e) => e[0]).join(' ');
    },
  }),

  // ================= Tier D =================
  problem({
    title: 'Minimum meeting rooms',
    topic: 'Heap', companyTier: 'D', companyTags: ['Amazon'],
    statement: 'Given meeting times as [start, end), find the minimum number of rooms needed so that no two meetings in the same room overlap. A meeting ending at time t frees its room for one starting at t.',
    inputFormat: 'First line: n. Next n lines: start and end.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start < end ≤ 10^9',
    tests: [
      { input: '3\n0 30\n5 10\n15 20', expectedOutput: '2' },
      { input: '2\n7 10\n2 4', expectedOutput: '1' },
      { input: '3\n1 5\n5 10\n10 15', expectedOutput: '1' },
      { input: '4\n1 10\n2 9\n3 8\n4 7', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Sort meetings by start time and keep a min-heap of end times for the rooms in use. For each meeting, if the earliest-ending room is free (end ≤ start), reuse it; otherwise open a new room. The heap size at the end is the answer. O(n log n). An alternative: sort starts and ends separately and sweep with two pointers.',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]);
      const m = l.slice(1, n + 1).map(nums).sort((a, b) => a[0] - b[0]);
      // small binary min-heap
      const h = [];
      const push = (v) => { h.push(v); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
      const pop = () => { const top = h[0]; const last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let s = i; if (a < h.length && h[a] < h[s]) s = a; if (b < h.length && h[b] < h[s]) s = b; if (s === i) break; [h[s], h[i]] = [h[i], h[s]]; i = s; } } return top; };
      for (const [s, e] of m) { if (h.length && h[0] <= s) pop(); push(e); }
      return String(h.length);
    },
    brute: (input) => {
      // Maximum number of meetings running at any single moment.
      const l = lines(input); const n = Number(l[0]); const m = l.slice(1, n + 1).map(nums);
      let best = 0;
      for (const [t] of m) best = Math.max(best, m.filter(([s, e]) => s <= t && t < e).length);
      return String(best);
    },
    randomInput: () => {
      const n = rand(1, 6);
      return `${n}\n${Array.from({ length: n }, () => { const s = rand(0, 10); return `${s} ${rand(s + 1, 12)}`; }).join('\n')}`;
    },
  }),
  problem({
    title: 'Fewest coins',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: ['Amazon'],
    statement: 'Given coin denominations (unlimited supply of each) and an amount, print the fewest coins that add up exactly to the amount, or -1 if it is impossible.',
    inputFormat: 'First line: n (number of denominations) and amount. Second line: n distinct positive integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 12, 0 ≤ amount ≤ 10^4, 1 ≤ coin ≤ 10^4',
    tests: [
      { input: '3 11\n1 2 5', expectedOutput: '3' },
      { input: '1 3\n2', expectedOutput: '-1' },
      { input: '1 0\n1', expectedOutput: '0' },
      { input: '3 6\n1 3 4', expectedOutput: '2' },
    ],
    exampleCount: 2,
    explanation: 'Greedy (largest coin first) fails: for coins 1, 3, 4 and amount 6 it picks 4 + 1 + 1 = 3 coins, but 3 + 3 = 2 is better. Use DP instead: dp[x] = fewest coins for amount x = min over coins c of dp[x − c] + 1, with dp[0] = 0. O(amount × n).',
    solve: (input) => {
      const l = lines(input); const [, amount] = nums(l[0]); const coins = nums(l[1]);
      const dp = new Array(amount + 1).fill(Infinity); dp[0] = 0;
      for (let x = 1; x <= amount; x++) for (const c of coins) if (c <= x && dp[x - c] + 1 < dp[x]) dp[x] = dp[x - c] + 1;
      return String(dp[amount] === Infinity ? -1 : dp[amount]);
    },
    brute: (input) => {
      // Breadth-first search over amounts: the first time we reach the target is the fewest coins.
      const l = lines(input); const [, amount] = nums(l[0]); const coins = nums(l[1]);
      if (amount === 0) return '0';
      let frontier = new Set([0]); const seen = new Set([0]);
      for (let steps = 1; frontier.size; steps++) {
        const next = new Set();
        for (const v of frontier) for (const c of coins) {
          const w = v + c; if (w === amount) return String(steps);
          if (w < amount && !seen.has(w)) { seen.add(w); next.add(w); }
        }
        frontier = next;
      }
      return '-1';
    },
    randomInput: () => { const n = rand(1, 3); const coins = [...new Set(randArray(n, 2, 9))]; return `${coins.length} ${rand(0, 30)}\n${coins.join(' ')}`; },
  }),
  problem({
    title: 'Longest increasing subsequence',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: ['Amazon'],
    statement: 'Given an array, find the length of the longest strictly increasing subsequence. The elements don\'t need to be next to each other, but must keep their order.',
    inputFormat: 'First line: n. Second line: n space-separated integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5 (an O(n²) solution is too slow), −10^9 ≤ value ≤ 10^9',
    tests: [
      { input: '8\n10 9 2 5 3 7 101 18', expectedOutput: '4' },
      { input: '6\n0 1 0 3 2 3', expectedOutput: '4' },
      { input: '7\n7 7 7 7 7 7 7', expectedOutput: '1' },
      { input: '1\n5', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'The O(n²) DP (best length ending at each index) is the expected first answer, but n = 10^5 needs O(n log n): keep an array tails where tails[k] is the smallest possible last value of an increasing subsequence of length k + 1. For each value, binary-search the first tail ≥ it and replace it (or append). The length of tails is the answer.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const tails = [];
      for (const x of a) {
        let lo = 0, hi = tails.length;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (tails[mid] < x) lo = mid + 1; else hi = mid; }
        tails[lo] = x;
      }
      return String(tails.length);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const dp = a.map(() => 1);
      for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
      return String(Math.max(...dp));
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, 0, 6).join(' ')}`; },
  }),
];
