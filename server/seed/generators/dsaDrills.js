// DSA pattern drills: the same technique in different disguises.
//
// Each family is one technique with one canonical input format, so a single
// reference solution (solve) and an independent brute-force solution
// (brute) cover every story. Stories only change the wording: a prefix-sum
// problem can be about rainfall, shop sales or marks. Recognising the
// technique under a new story is the skill coding rounds test.
//
// gen(r, size) makes a test input ('small' | 'medium' | 'large').
// edges are fixed edge-case inputs every variant is tested on.

const { SERVICE, MID, PRODUCT } = require('../questions/dsaHelpers');

const MIDP = [...MID, ...PRODUCT];
const L = (s) => s.trim().split('\n').map((x) => x.trim());
const N = (s) => (s || '').trim().split(/\s+/).filter(Boolean).map(Number);
const SIZE = { small: 0, medium: 1, large: 2 };
const by = (size, a, b, c) => [a, b, c][SIZE[size]];
const arr = (r, n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi));

const CITIES = ['Pune', 'Bengaluru', 'Chennai', 'Jaipur', 'Kochi', 'Indore', 'Lucknow', 'Nagpur'];
const SHOPS = ['a bakery', 'a mobile shop', 'a bookstore', 'a pharmacy', 'a tea stall', 'a sweet shop'];

const families = [
  // ---------------------------------------------------------------- Arrays
  {
    id: 'drill-prefix-sum', topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    technique: 'prefix sums',
    constraints: '1 ≤ n, q ≤ 10^5, 0 ≤ value ≤ 10^4, 1 ≤ l ≤ r ≤ n',
    explain: 'Build a prefix-sum array once, where prefix[i] is the total of the first i values. Each question is then prefix[r] − prefix[l − 1], so every answer is O(1) and the whole solution is O(n + q). Adding up each range separately is O(n × q), too slow at these limits.',
    gen(r, size) {
      const n = by(size, r.int(4, 7), r.int(20, 40), 150), q = by(size, r.int(2, 3), r.int(5, 8), 30);
      const qs = Array.from({ length: q }, () => { const a = r.int(1, n); return `${a} ${r.int(a, n)}`; });
      return `${n} ${q}\n${arr(r, n, 0, 99).join(' ')}\n${qs.join('\n')}`;
    },
    edges: ['1 1\n0\n1 1', '3 2\n5 5 5\n1 3\n3 3'],
    solve: (input) => {
      const l = L(input); const [n, q] = N(l[0]); const a = N(l[1]); const p = [0];
      for (let i = 0; i < n; i++) p.push(p[i] + a[i]);
      return Array.from({ length: q }, (_, i) => { const [x, y] = N(l[2 + i]); return p[y] - p[x - 1]; }).join('\n');
    },
    brute: (input) => {
      const l = L(input); const [, q] = N(l[0]); const a = N(l[1]);
      return Array.from({ length: q }, (_, i) => { const [x, y] = N(l[2 + i]); return a.slice(x - 1, y).reduce((s, v) => s + v, 0); }).join('\n');
    },
    stories: [
      (r) => ({
        title: 'Rainfall between two days',
        statement: `A weather station in ${r.pick(CITIES)} records the rainfall (in mm) on each of n days. You get q questions; each asks for the total rainfall from day l to day r, inclusive. Answer every question.`,
        inputFormat: 'First line: n (days) and q (questions). Second line: the rainfall on each day. Next q lines: l and r.',
        outputFormat: 'q lines: the total rainfall for each question.',
        hint: 'Each question is the sum of a range of days.',
      }),
      (r) => ({
        title: 'Sales report',
        statement: `The owner of ${r.pick(SHOPS)} writes down the day's sales (in ₹ hundreds) every day for n days. The accountant asks q questions, each about the total sales from day l to day r, inclusive.`,
        inputFormat: 'First line: n (days) and q (questions). Second line: n daily sales figures. Next q lines: l and r.',
        outputFormat: 'q lines: total sales for each question.',
        hint: 'Every question is a range sum over days.',
      }),
      () => ({
        title: 'Marks of a range of roll numbers',
        statement: 'Students with roll numbers 1 to n each have a mark. A teacher asks q questions: what is the total mark of students with roll numbers l to r, inclusive?',
        inputFormat: 'First line: n (students) and q (questions). Second line: the marks of roll numbers 1 to n. Next q lines: l and r.',
        outputFormat: 'q lines: the total for each question.',
        hint: 'Roll numbers l..r form a contiguous range, so each question is a range sum.',
      }),
      () => ({
        title: 'Steps over a stretch of days',
        statement: 'A fitness app stores how many hundreds of steps you walked on each of n days. It answers q questions of the form "how many hundreds of steps did I walk from day l to day r?"',
        inputFormat: 'First line: n and q. Second line: n daily step counts (in hundreds). Next q lines: l and r.',
        outputFormat: 'q lines, one total per question.',
        hint: 'A total over consecutive days is a range sum.',
      }),
      () => ({
        title: 'Range sum queries',
        statement: 'Given an array of n non-negative integers and q queries (l, r), print the sum of the elements from position l to position r (1-based, inclusive) for each query.',
        inputFormat: 'First line: n and q. Second line: n integers. Next q lines: l and r.',
        outputFormat: 'q lines, one sum per query.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-kadane', topic: 'Arrays', companyTier: 'B', companyTags: MID,
    technique: "maximum subarray sum (Kadane's algorithm)",
    constraints: '1 ≤ n ≤ 10^5, −10^4 ≤ value ≤ 10^4',
    explain: "Kadane's algorithm: keep the best total of a stretch ending today (either extend yesterday's stretch or start fresh: cur = max(x, cur + x)) and the best total seen overall. Start both at the first value so an all-negative input still gives the least negative value. O(n).",
    gen(r, size) { const n = by(size, r.int(4, 7), r.int(20, 40), 150); return `${n}\n${arr(r, n, -50, 50).join(' ')}`; },
    edges: ['1\n-5', '3\n-2 -1 -3', '4\n1 2 3 4'],
    solve: (input) => { const a = N(L(input)[1]); let c = a[0], b = a[0]; for (let i = 1; i < a.length; i++) { c = Math.max(a[i], c + a[i]); b = Math.max(b, c); } return String(b); },
    brute: (input) => { const a = N(L(input)[1]); let b = -Infinity; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; b = Math.max(b, s); } } return String(b); },
    stories: [
      () => ({
        title: "A trader's best streak",
        statement: "A trader's profit or loss (in ₹ thousands) is recorded for each of n trading days; losses are negative. Find the largest total profit over any run of consecutive days (at least one day).",
        inputFormat: 'First line: n. Second line: n daily results.',
        outputFormat: 'One integer: the best total.',
        hint: 'The best run of consecutive days is a maximum subarray.',
      }),
      () => ({
        title: 'Best run of levels',
        statement: 'In a game, finishing each of n levels changes your score by some amount; some levels cost points. You may replay any one block of consecutive levels. What is the largest total score change you can get from one block?',
        inputFormat: 'First line: n. Second line: the score change for each level.',
        outputFormat: 'One integer.',
        hint: 'A block of consecutive levels with the largest total is a maximum subarray.',
      }),
      () => ({
        title: 'Best period for a bank account',
        statement: "A bank account's net change for each of n days is listed (deposits minus withdrawals). Find the largest total net change over any period of consecutive days.",
        inputFormat: 'First line: n. Second line: n daily net changes.',
        outputFormat: 'One integer.',
        hint: 'Consecutive days with the largest total: maximum subarray.',
      }),
      () => ({
        title: 'Maximum subarray sum',
        statement: 'Given an array of integers, print the largest sum of any non-empty contiguous subarray.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-increasing-run', topic: 'Arrays', companyTier: 'A', companyTags: SERVICE,
    technique: 'a single pass tracking the current run',
    constraints: '1 ≤ n ≤ 10^5',
    explain: 'Walk once through the values keeping the length of the current strictly increasing run: if a value is bigger than the one before, the run grows by 1, otherwise it restarts at 1. Track the longest run seen. O(n). Equal values break the run because the increase must be strict.',
    gen(r, size) { const n = by(size, r.int(4, 8), r.int(20, 40), 150); return `${n}\n${arr(r, n, 1, by(size, 9, 30, 60)).join(' ')}`; },
    edges: ['1\n5', '4\n4 3 2 1', '5\n1 2 2 3 4'],
    solve: (input) => { const a = N(L(input)[1]); let cur = 1, best = 1; for (let i = 1; i < a.length; i++) { cur = a[i] > a[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return String(best); },
    brute: (input) => {
      const a = N(L(input)[1]); let best = 1;
      for (let i = 0; i < a.length; i++) for (let j = i; j < a.length; j++) { let ok = true; for (let k = i + 1; k <= j; k++) if (a[k] <= a[k - 1]) ok = false; if (ok) best = Math.max(best, j - i + 1); }
      return String(best);
    },
    stories: [
      () => ({
        title: 'Longest improving streak',
        statement: "A student's marks in n weekly tests are listed in order. Find the length of the longest stretch of consecutive tests in which every mark is strictly higher than the one before.",
        inputFormat: 'First line: n. Second line: n marks.',
        outputFormat: 'One integer.',
        hint: 'A run of consecutive, strictly increasing values.',
      }),
      (r) => ({
        title: 'Warming days',
        statement: `The daily maximum temperature in ${r.pick(CITIES)} is recorded for n days. Find the longest run of consecutive days in which each day was strictly warmer than the previous one.`,
        inputFormat: 'First line: n. Second line: n temperatures.',
        outputFormat: 'One integer: the length of the longest warming run.',
        hint: 'Longest strictly increasing contiguous run.',
      }),
      () => ({
        title: 'Longest increasing contiguous run',
        statement: 'Given an array, print the length of the longest contiguous subarray in which each element is strictly greater than the previous one.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Sliding window
  {
    id: 'drill-window-fixed', topic: 'Sliding Window', companyTier: 'A', companyTags: SERVICE,
    technique: 'a fixed-size sliding window',
    constraints: '1 ≤ k ≤ n ≤ 10^5, 0 ≤ value ≤ 10^4',
    explain: 'Add up the first k values, then slide the window one step at a time: add the value entering on the right and subtract the one leaving on the left. Track the largest total. O(n), instead of re-adding k values at every position (O(n × k)).',
    gen(r, size) { const n = by(size, r.int(4, 8), r.int(20, 40), 150); return `${n} ${r.int(1, n)}\n${arr(r, n, 0, 100).join(' ')}`; },
    edges: ['1 1\n7', '5 5\n1 2 3 4 5', '4 1\n3 9 2 9'],
    solve: (input) => {
      const l = L(input); const [n, k] = N(l[0]); const a = N(l[1]); let s = 0;
      for (let i = 0; i < k; i++) s += a[i];
      let best = s; for (let i = k; i < n; i++) { s += a[i] - a[i - k]; best = Math.max(best, s); }
      return String(best);
    },
    brute: (input) => {
      const l = L(input); const [n, k] = N(l[0]); const a = N(l[1]); let best = -Infinity;
      for (let i = 0; i + k <= n; i++) best = Math.max(best, a.slice(i, i + k).reduce((s, v) => s + v, 0));
      return String(best);
    },
    stories: [
      (r) => {
        const shop = r.pick(SHOPS);
        return {
        title: 'Best k-day sales stretch',
        statement: `${shop[0].toUpperCase()}${shop.slice(1)} records its daily sales for n days. The owner wants to know the highest total sales over any k consecutive days.`,
        inputFormat: 'First line: n (days) and k. Second line: n daily sales figures.',
        outputFormat: 'One integer: the highest k-day total.',
        hint: 'Every k consecutive days form a window of fixed size k.',
        };
      },
      () => ({
        title: 'Busiest hours at the station',
        statement: 'A metro station counts visitors every hour for n hours. Find the largest number of visitors in any block of k consecutive hours, to plan staff for the busiest stretch.',
        inputFormat: 'First line: n (hours) and k. Second line: n hourly visitor counts.',
        outputFormat: 'One integer.',
        hint: 'k consecutive hours is a fixed-size window.',
      }),
      () => ({
        title: "A batsman's best run of matches",
        statement: "A batsman's runs in n consecutive matches are listed. Selectors want his highest total over any k consecutive matches.",
        inputFormat: 'First line: n (matches) and k. Second line: runs in each match.',
        outputFormat: 'One integer.',
        hint: 'k consecutive matches: a window of size k.',
      }),
      () => ({
        title: 'Maximum sum of k consecutive elements',
        statement: 'Given an array of n non-negative integers and k, print the largest sum of any k consecutive elements.',
        inputFormat: 'First line: n and k. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-window-budget', topic: 'Sliding Window', companyTier: 'B', companyTags: MIDP,
    technique: 'a variable-size sliding window',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ value ≤ 10^4, 1 ≤ S ≤ 10^9',
    explain: "Grow the window by moving its right end. Whenever the total goes over S, shrink it from the left until it fits again. All values are positive, so shrinking always lowers the total, which makes this two-pointer window correct. Track the longest valid window. O(n). With negative values this trick fails and you'd need prefix sums.",
    gen(r, size) { const n = by(size, r.int(4, 8), r.int(20, 40), 150); const a = arr(r, n, 1, 50); return `${n} ${r.int(1, Math.max(2, Math.floor(a.reduce((s, v) => s + v, 0) * 0.4)))}\n${a.join(' ')}`; },
    edges: ['1 5\n10', '3 100\n1 2 3', '4 3\n3 3 3 3'],
    solve: (input) => {
      const l = L(input); const [, S] = N(l[0]); const a = N(l[1]); let left = 0, sum = 0, best = 0;
      for (let rt = 0; rt < a.length; rt++) { sum += a[rt]; while (sum > S) sum -= a[left++]; best = Math.max(best, rt - left + 1); }
      return String(best);
    },
    brute: (input) => {
      const l = L(input); const [, S] = N(l[0]); const a = N(l[1]); let best = 0;
      for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; if (s <= S) best = Math.max(best, j - i + 1); } }
      return String(best);
    },
    stories: [
      () => ({
        title: 'Shopping along a street',
        statement: 'A street has n stalls in a row; stall i sells one item at price p[i]. You have S rupees and want to buy one item from each of as many consecutive stalls as possible. What is the largest number of consecutive stalls you can buy from?',
        inputFormat: 'First line: n and S. Second line: n prices.',
        outputFormat: 'One integer (0 if you cannot afford any single item).',
        hint: 'Longest stretch of consecutive stalls whose total fits the budget.',
      }),
      () => ({
        title: 'Videos on a data limit',
        statement: 'A playlist has n videos in order, each using some MB of data. With S MB left, you want to watch the longest continuous part of the playlist without going over. How many videos can you watch?',
        inputFormat: 'First line: n and S. Second line: the data each video uses.',
        outputFormat: 'One integer.',
        hint: 'Longest contiguous stretch with total at most S.',
      }),
      () => ({
        title: 'Chapters before the exam',
        statement: 'A textbook has n chapters in order, each taking some minutes to revise. You have S minutes and want to revise the largest number of consecutive chapters. What is that number?',
        inputFormat: 'First line: n and S. Second line: the minutes needed for each chapter.',
        outputFormat: 'One integer.',
        hint: 'Longest contiguous run whose total stays within S.',
      }),
      () => ({
        title: 'Longest subarray with sum at most S',
        statement: 'Given an array of positive integers and S, print the length of the longest contiguous subarray whose sum is at most S (0 if none).',
        inputFormat: 'First line: n and S. Second line: n positive integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Hashing
  {
    id: 'drill-pair-sum', topic: 'Hashing', companyTier: 'A', companyTags: SERVICE,
    technique: 'a hash set of values seen so far',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ value ≤ 10^9',
    explain: 'Walk through the values, and for each one check whether target − value has already been seen (in a hash set); if so, a pair exists. Then add the value to the set. O(n). Checking every pair is O(n²). Using two different items matters: one item of 5 cannot pair with itself to make 10.',
    gen(r, size) { const n = by(size, r.int(3, 7), r.int(20, 40), 150); return `${n} ${r.int(2, 120)}\n${arr(r, n, 1, 60).join(' ')}`; },
    edges: ['1 10\n5', '2 10\n5 5', '3 6\n3 1 2'],
    solve: (input) => {
      const l = L(input); const [, t] = N(l[0]); const seen = new Set();
      for (const x of N(l[1])) { if (seen.has(t - x)) return 'YES'; seen.add(x); }
      return 'NO';
    },
    brute: (input) => {
      const l = L(input); const [, t] = N(l[0]); const a = N(l[1]);
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === t) return 'YES';
      return 'NO';
    },
    stories: [
      () => ({
        title: 'Two gifts for the exact budget',
        statement: 'You have a gift card worth exactly T rupees and must spend all of it on two different gifts from a list of n prices. Print YES if two different gifts cost exactly T together, otherwise NO.',
        inputFormat: 'First line: n and T. Second line: n prices.',
        outputFormat: 'YES or NO.',
        hint: 'Find two different values that add up to the target.',
      }),
      () => ({
        title: 'Two songs for the flight',
        statement: 'A flight is exactly T minutes long. From n songs with known lengths, can you pick two different songs whose lengths add up to exactly T? Print YES or NO.',
        inputFormat: 'First line: n and T. Second line: n song lengths.',
        outputFormat: 'YES or NO.',
        hint: 'Two values that sum to a target.',
      }),
      () => ({
        title: 'Balancing a drone load',
        statement: 'A delivery drone must carry exactly T grams, made up of exactly two different parcels. Given n parcel weights, print YES if some two parcels weigh exactly T together.',
        inputFormat: 'First line: n and T. Second line: n weights.',
        outputFormat: 'YES or NO.',
        hint: 'A pair with a given sum.',
      }),
      () => ({
        title: 'Pair with a given sum',
        statement: 'Given n integers and a target T, print YES if two elements at different positions add up to T, otherwise NO.',
        inputFormat: 'First line: n and T. Second line: n integers.',
        outputFormat: 'YES or NO.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-pair-diff', topic: 'Hashing', companyTier: 'B', companyTags: MID,
    technique: 'counting with a hash map',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ k ≤ 10^9, 1 ≤ value ≤ 10^9',
    explain: 'Count how often each value appears. For k > 0, every value x pairs with every copy of x + k, so add count[x] × count[x + k]. For k = 0, pairs come from equal values: c copies give c × (c − 1) / 2 pairs. O(n). Checking all pairs is O(n²), and forgetting the k = 0 case is the usual bug.',
    gen(r, size) { const n = by(size, r.int(3, 7), r.int(20, 40), 150); return `${n} ${r.int(0, 6)}\n${arr(r, n, 1, by(size, 8, 20, 30)).join(' ')}`; },
    edges: ['1 0\n5', '3 0\n2 2 2', '4 1\n1 2 3 4'],
    solve: (input) => {
      const l = L(input); const [, k] = N(l[0]); const c = new Map();
      for (const x of N(l[1])) c.set(x, (c.get(x) || 0) + 1);
      let t = 0;
      for (const [x, m] of c) t += k === 0 ? (m * (m - 1)) / 2 : m * (c.get(x + k) || 0);
      return String(t);
    },
    brute: (input) => {
      const l = L(input); const [, k] = N(l[0]); const a = N(l[1]); let t = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.abs(a[i] - a[j]) === k) t++;
      return String(t);
    },
    stories: [
      () => ({
        title: 'Height pairs for a drill',
        statement: "A PT teacher needs pairs of students whose heights differ by exactly k cm. Given the heights of n students, count the pairs of students (i, j) with i < j whose heights differ by exactly k.",
        inputFormat: 'First line: n and k. Second line: n heights.',
        outputFormat: 'One integer: the number of pairs.',
        hint: 'Count pairs whose values differ by exactly k.',
      }),
      () => ({
        title: 'Price pairs for a combo offer',
        statement: 'A store wants combo offers from pairs of products whose prices differ by exactly k rupees. Given n product prices, count such pairs of products.',
        inputFormat: 'First line: n and k. Second line: n prices.',
        outputFormat: 'One integer.',
        hint: 'Pairs with a fixed difference.',
      }),
      () => ({
        title: 'Pairs with difference k',
        statement: 'Given n integers and k, count the pairs of positions i < j with |a[i] − a[j]| = k.',
        inputFormat: 'First line: n and k. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-most-frequent', topic: 'Hashing', companyTier: 'A', companyTags: SERVICE,
    technique: 'counting with a hash map',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ value ≤ 10^9',
    explain: 'Count each value in a hash map, then pick the value with the highest count, breaking ties by choosing the smaller value. O(n). Read the tie rule carefully: it is the most common source of wrong answers in this type of question.',
    gen(r, size) { const n = by(size, r.int(3, 8), r.int(20, 40), 150); return `${n}\n${arr(r, n, 1, by(size, 5, 12, 20)).join(' ')}`; },
    edges: ['1\n42', '4\n3 3 1 1', '5\n5 4 3 2 1'],
    solve: (input) => {
      const c = new Map(); for (const x of N(L(input)[1])) c.set(x, (c.get(x) || 0) + 1);
      let best = null, bc = 0;
      for (const [x, m] of c) if (m > bc || (m === bc && x < best)) { best = x; bc = m; }
      return String(best);
    },
    brute: (input) => {
      const a = N(L(input)[1]); const cnt = (x) => a.filter((y) => y === x).length;
      return String([...a].sort((x, y) => cnt(y) - cnt(x) || x - y)[0]);
    },
    stories: [
      () => ({
        title: 'Class election',
        statement: 'n students vote for a class representative by writing the candidate\'s ID number. Print the ID with the most votes. If there is a tie, print the smallest ID among those tied.',
        inputFormat: 'First line: n. Second line: n votes (candidate IDs).',
        outputFormat: 'One integer: the winning ID.',
        hint: 'The most frequent value, ties broken by the smaller value.',
      }),
      () => ({
        title: 'Most ordered dish',
        statement: 'The college canteen logs the code of every dish ordered today. Print the code ordered most often; on a tie, print the smallest code.',
        inputFormat: 'First line: n (orders). Second line: n dish codes.',
        outputFormat: 'One integer.',
        hint: 'Most frequent value with a tie rule.',
      }),
      () => ({
        title: 'Most common error code',
        statement: 'A server log lists n error codes. Print the code that occurs most often (the smallest one if several are tied), so the team knows what to fix first.',
        inputFormat: 'First line: n. Second line: n error codes.',
        outputFormat: 'One integer.',
        hint: 'Most frequent value.',
      }),
      () => ({
        title: 'Most frequent element',
        statement: 'Print the value that appears most often in the array; if several are tied, print the smallest of them.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-first-repeat', topic: 'Hashing', companyTier: 'A', companyTags: SERVICE,
    technique: 'a hash set of values seen so far',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ value ≤ 10^9',
    explain: 'Go through the values in order with a hash set. The first value that is already in the set is the answer, because its repeat comes earliest. If you finish without a repeat, print −1. O(n). Note this is "first value to repeat", not "first value that has a duplicate somewhere": in 1 2 3 2 1 the answer is 2.',
    gen(r, size) { const n = by(size, r.int(3, 8), r.int(15, 30), 120); return `${n}\n${arr(r, n, 1, by(size, 9, 40, 400)).join(' ')}`; },
    edges: ['1\n5', '5\n1 2 3 2 1', '4\n7 7 8 8'],
    solve: (input) => { const s = new Set(); for (const x of N(L(input)[1])) { if (s.has(x)) return String(x); s.add(x); } return '-1'; },
    brute: (input) => { const a = N(L(input)[1]); for (let j = 0; j < a.length; j++) for (let i = 0; i < j; i++) if (a[i] === a[j]) return String(a[j]); return '-1'; },
    stories: [
      () => ({
        title: 'Duplicate ticket at the gate',
        statement: 'At a college fest gate, n ticket numbers are scanned in order. A fake ticket shows up as a number that was already scanned. Print the first ticket number that is scanned a second time, or -1 if no ticket repeats.',
        inputFormat: 'First line: n. Second line: the ticket numbers in scan order.',
        outputFormat: 'One integer.',
        hint: 'The first value whose repeat appears earliest.',
      }),
      () => ({
        title: 'Proxy attendance',
        statement: 'A biometric attendance log lists n student IDs in the order they were recorded. Print the first ID that appears for the second time (a likely proxy), or -1 if every ID appears once.',
        inputFormat: 'First line: n. Second line: n IDs in order.',
        outputFormat: 'One integer.',
        hint: 'First value to repeat.',
      }),
      () => ({
        title: 'First repeating element',
        statement: 'Scanning the array from left to right, print the first value that has already appeared earlier. Print -1 if all values are distinct.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Stack
  {
    id: 'drill-brackets', topic: 'Stack', companyTier: 'A', companyTags: SERVICE,
    technique: 'a stack of open brackets',
    constraints: '1 ≤ length ≤ 10^5',
    explain: 'Push each opening bracket. For each closing bracket, the stack top must be the matching opener, so pop it; otherwise the answer is NO. At the end the stack must be empty (leftover openers also mean NO). O(n).',
    gen(r, size) {
      const len = by(size, r.int(2, 6), r.int(10, 20), 80);
      if (r.next() < 0.5) {
        const pairs = ['()', '[]', '{}']; const build = (k) => (k <= 0 ? '' : r.next() < 0.5 ? (() => { const p = r.pick(pairs); return p[0] + build(k - 2) + p[1]; })() : build(Math.floor(k / 2)) + build(k - Math.floor(k / 2)));
        return build(len) || '()';
      }
      return Array.from({ length: len }, () => '()[]{}'[r.int(0, 5)]).join('');
    },
    edges: ['(', '()', '([{}])', '(]'],
    solve: (input) => { const m = { ')': '(', ']': '[', '}': '{' }; const st = []; for (const c of input.trim()) { if ('([{'.includes(c)) st.push(c); else if (st.pop() !== m[c]) return 'NO'; } return st.length ? 'NO' : 'YES'; },
    brute: (input) => { let s = input.trim(), p; do { p = s; s = s.replace(/\(\)|\[\]|\{\}/g, ''); } while (s !== p); return s ? 'NO' : 'YES'; },
    stories: [
      () => ({
        title: 'Code editor bracket check',
        statement: 'A code editor highlights a line when its brackets don\'t match. Given just the brackets from a line of code, print YES if every bracket is closed by the same type in the correct order, otherwise NO.',
        inputFormat: 'One line: a string of the characters ( ) [ ] { }.',
        outputFormat: 'YES or NO.',
        hint: 'Classic matching brackets.',
      }),
      () => ({
        title: 'Nested boxes',
        statement: 'Packing instructions use ( ), [ ] and { } to show boxes opened and closed in order; a box must be closed before the box containing it. Print YES if the instructions are valid, otherwise NO.',
        inputFormat: 'One line: the instructions as a bracket string.',
        outputFormat: 'YES or NO.',
        hint: 'Nesting that must close in reverse order: a stack.',
      }),
      () => ({
        title: 'Balanced brackets',
        statement: 'Given a string of brackets ( ) [ ] { }, print YES if it is balanced, otherwise NO.',
        inputFormat: 'One line: the string.',
        outputFormat: 'YES or NO.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-next-greater', topic: 'Stack', companyTier: 'B', companyTags: MIDP,
    technique: 'a monotonic stack',
    constraints: '1 ≤ n ≤ 10^5',
    explain: 'Keep a stack of positions still waiting for an answer, with their values decreasing from bottom to top. Each new value pops every waiting position with a smaller value; the new value is their answer. Then push the new position. Anything left at the end gets −1. Each position is pushed and popped once: O(n).',
    gen(r, size) { const n = by(size, r.int(3, 7), r.int(15, 30), 120); return `${n}\n${arr(r, n, 1, by(size, 9, 30, 100)).join(' ')}`; },
    edges: ['1\n5', '3\n3 3 3', '3\n1 2 3'],
    solve: (input) => { const a = N(L(input)[1]); const res = a.map(() => -1); const st = []; a.forEach((x, i) => { while (st.length && a[st[st.length - 1]] < x) res[st.pop()] = x; st.push(i); }); return res.join(' '); },
    brute: (input) => { const a = N(L(input)[1]); return a.map((x, i) => { const f = a.slice(i + 1).find((y) => y > x); return f === undefined ? -1 : f; }).join(' '); },
    stories: [
      () => ({
        title: 'Taller building to the east',
        statement: 'n buildings stand in a row from west to east. For each building, print the height of the first building to its east that is strictly taller, or -1 if none is.',
        inputFormat: 'First line: n. Second line: n heights from west to east.',
        outputFormat: 'n space-separated integers.',
        hint: 'For each value, the next strictly greater value to its right.',
      }),
      () => ({
        title: 'Next higher price',
        statement: "A share's closing price is listed for n days. For each day, print the first later closing price that is strictly higher, or -1 if the price never goes higher.",
        inputFormat: 'First line: n. Second line: n prices.',
        outputFormat: 'n space-separated integers.',
        hint: 'Next greater element.',
      }),
      () => ({
        title: 'Next greater element',
        statement: 'For each element, print the first element to its right that is strictly greater, or -1 if there is none.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'n space-separated integers.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Binary search
  {
    id: 'drill-count-at-most', topic: 'Binary Search', companyTier: 'B', companyTags: MID,
    technique: 'binary search on a sorted list',
    constraints: '1 ≤ n, q ≤ 10^5, values sorted in non-decreasing order, 0 ≤ value, x ≤ 10^9',
    explain: 'The list is sorted, so the values at most x form a prefix of it. Binary search for the first position holding a value greater than x (the upper bound); that position is the count. O(log n) per question, O((n + q) log n) overall, instead of scanning the list for every question.',
    gen(r, size) {
      const n = by(size, r.int(3, 7), r.int(20, 40), 150), q = by(size, r.int(2, 3), r.int(5, 8), 30);
      const a = arr(r, n, 0, by(size, 20, 200, 1000)).sort((x, y) => x - y);
      return `${n} ${q}\n${a.join(' ')}\n${Array.from({ length: q }, () => r.int(-1, a[n - 1] + 2)).join('\n')}`;
    },
    edges: ['1 2\n5\n4\n5', '3 1\n2 2 2\n2'],
    solve: (input) => {
      const l = L(input); const [n, q] = N(l[0]); const a = N(l[1]);
      return Array.from({ length: q }, (_, i) => { const x = Number(l[2 + i]); let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m + 1; else hi = m; } return lo; }).join('\n');
    },
    brute: (input) => { const l = L(input); const [, q] = N(l[0]); const a = N(l[1]); return Array.from({ length: q }, (_, i) => a.filter((v) => v <= Number(l[2 + i])).length).join('\n'); },
    stories: [
      () => ({
        title: 'How many scored at most x?',
        statement: 'The marks of n students are given in sorted order. A teacher asks q questions: how many students scored at most x marks?',
        inputFormat: 'First line: n and q. Second line: n marks in non-decreasing order. Next q lines: x.',
        outputFormat: 'q lines, one count per question.',
        hint: 'Count values ≤ x in a sorted list: binary search.',
      }),
      () => ({
        title: 'Affordable products',
        statement: 'An online store lists n product prices sorted from cheapest. For each of q shoppers with a budget of x, print how many products cost at most x.',
        inputFormat: 'First line: n and q. Second line: n sorted prices. Next q lines: a budget x.',
        outputFormat: 'q lines.',
        hint: 'Sorted data + many "how many ≤ x" questions: binary search.',
      }),
      () => ({
        title: 'Trains departed by time x',
        statement: 'A station lists the departure times of n trains (minutes after midnight) in order. For each of q passengers arriving at minute x, print how many trains have departed at or before minute x.',
        inputFormat: 'First line: n and q. Second line: n departure times in non-decreasing order. Next q lines: x.',
        outputFormat: 'q lines.',
        hint: 'Upper bound in a sorted list.',
      }),
      () => ({
        title: 'Count elements at most x',
        statement: 'Given a sorted array and q queries, print how many elements are at most x for each query x.',
        inputFormat: 'First line: n and q. Second line: n sorted integers. Next q lines: x.',
        outputFormat: 'q lines.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-min-capacity', topic: 'Binary Search', companyTier: 'C', companyTags: MIDP,
    technique: 'binary search on the answer',
    constraints: '1 ≤ D ≤ n ≤ 10^5, 1 ≤ value ≤ 10^4',
    explain: 'If a capacity C works, any bigger capacity also works, so the answer can be binary searched between max(values) and sum(values). To test a capacity, go through the items in order, starting a new day whenever the next item would overflow, and check you need at most D days. O(n log(sum)). Trying every capacity one by one is far too slow at these limits.',
    gen(r, size) { const n = by(size, r.int(2, 6), r.int(10, 20), 60); return `${n} ${r.int(1, n)}\n${arr(r, n, 1, 20).join(' ')}`; },
    edges: ['1 1\n10', '3 3\n1 2 3', '3 1\n1 2 3'],
    solve: (input) => {
      const l = L(input); const [, D] = N(l[0]); const w = N(l[1]);
      const days = (cap) => { let d = 1, cur = 0; for (const x of w) { if (cur + x > cap) { d++; cur = 0; } cur += x; } return d; };
      let lo = Math.max(...w), hi = w.reduce((s, x) => s + x, 0);
      while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (days(m) <= D) hi = m; else lo = m + 1; }
      return String(lo);
    },
    brute: (input) => {
      const l = L(input); const [, D] = N(l[0]); const w = N(l[1]);
      for (let cap = 1; ; cap++) {
        if (cap < Math.max(...w)) continue;
        let d = 1, cur = 0; for (const x of w) { if (cur + x > cap) { d++; cur = 0; } cur += x; }
        if (d <= D) return String(cap);
      }
    },
    stories: [
      () => ({
        title: 'Smallest courier van',
        statement: 'n parcels must be delivered in the given order within D days. Each day the van carries the next few parcels in order, and the total weight carried in one day cannot exceed the van\'s capacity. What is the smallest capacity that gets everything delivered in D days?',
        inputFormat: 'First line: n and D. Second line: n parcel weights in order.',
        outputFormat: 'One integer: the minimum capacity.',
        hint: 'Search for the smallest capacity that works.',
      }),
      () => ({
        title: 'Pages per day',
        statement: 'A book has n chapters in order with given page counts. You must finish it in D days, reading whole chapters only and in order. What is the smallest number of pages per day that makes this possible?',
        inputFormat: 'First line: n and D. Second line: page counts of the chapters.',
        outputFormat: 'One integer.',
        hint: 'Binary search on the daily page limit.',
      }),
      () => ({
        title: 'Painters and boards',
        statement: 'n boards stand in a row with given lengths, and D painters each paint one stretch of consecutive boards. Every painter paints at the same speed. What is the smallest possible length of the longest stretch any painter gets?',
        inputFormat: 'First line: n and D. Second line: n board lengths.',
        outputFormat: 'One integer.',
        hint: 'Splitting into D consecutive groups minimising the largest group: binary search on the answer.',
      }),
      () => ({
        title: 'Split into D parts with the smallest maximum sum',
        statement: 'Split the array into at most D contiguous parts so that the largest part sum is as small as possible. Print that smallest possible largest sum.',
        inputFormat: 'First line: n and D. Second line: n positive integers.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Intervals
  {
    id: 'drill-merge-cover', topic: 'Intervals', companyTier: 'B', companyTags: MIDP,
    technique: 'sorting and merging intervals',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start < end ≤ 10^9',
    explain: 'Sort the intervals by start. Walk through them: if the next one starts at or before the current block\'s end, extend the block; otherwise close the block (count it and add its length) and start a new one. Intervals that only touch merge too. O(n log n).',
    gen(r, size) {
      const n = by(size, r.int(2, 5), r.int(8, 15), 40);
      return `${n}\n${Array.from({ length: n }, () => { const s = r.int(0, 45); return `${s} ${r.int(s + 1, Math.min(50, s + 10))}`; }).join('\n')}`;
    },
    edges: ['1\n0 5', '2\n1 3\n3 5', '2\n1 2\n3 4'],
    solve: (input) => {
      const l = L(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(N).sort((a, b) => a[0] - b[0]);
      let blocks = 0, total = 0, cs = iv[0][0], ce = iv[0][1];
      for (const [s, e] of iv.slice(1)) { if (s <= ce) ce = Math.max(ce, e); else { blocks++; total += ce - cs; cs = s; ce = e; } }
      return `${blocks + 1} ${total + ce - cs}`;
    },
    brute: (input) => {
      const l = L(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(N); const cov = new Array(60).fill(false);
      for (const [s, e] of iv) for (let x = s; x < e; x++) cov[x] = true;
      let blocks = 0, total = 0; for (let x = 0; x < 60; x++) { if (cov[x]) total++; if (cov[x] && !cov[x - 1]) blocks++; }
      return `${blocks} ${total}`;
    },
    stories: [
      () => ({
        title: 'Room booked time',
        statement: 'A seminar hall has n bookings, each from a start hour to an end hour (start included, end excluded); bookings may overlap. Merge them and print how many separate booked blocks there are and the total number of hours the hall is booked.',
        inputFormat: 'First line: n. Next n lines: start and end.',
        outputFormat: 'Two integers: the number of blocks and the total booked hours.',
        hint: 'Merge overlapping intervals, then count and measure them.',
      }),
      () => ({
        title: 'Road under repair',
        statement: 'n repair crews each work on a stretch of a highway from kilometre a to kilometre b; stretches may overlap. How many separate stretches of road are under repair, and what total length is affected?',
        inputFormat: 'First line: n. Next n lines: a and b.',
        outputFormat: 'Two integers: the number of stretches and the total length.',
        hint: 'Overlapping stretches merge into one: merge intervals.',
      }),
      () => ({
        title: 'Ad slots on TV',
        statement: 'A channel schedules n ads, each from minute s to minute e; slots may overlap. Print the number of separate ad blocks after merging overlaps, and the total minutes covered by ads.',
        inputFormat: 'First line: n. Next n lines: s and e.',
        outputFormat: 'Two integers.',
        hint: 'Merge intervals.',
      }),
      () => ({
        title: 'Merge intervals and measure them',
        statement: 'Given n intervals [start, end), merge overlapping or touching intervals. Print the number of merged intervals and their total length.',
        inputFormat: 'First line: n. Next n lines: start and end.',
        outputFormat: 'Two integers.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-max-overlap', topic: 'Intervals', companyTier: 'C', companyTags: PRODUCT,
    technique: 'a sweep over sorted start and end times',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start < end ≤ 10^9',
    explain: 'Turn each interval into a +1 event at its start and a −1 event at its end, sort the events (an end before a start at the same time, because a resource freed at t can be reused at t), and sweep while keeping a running count. The largest count is the answer. O(n log n). A min-heap of end times gives the same result.',
    gen(r, size) {
      const n = by(size, r.int(2, 5), r.int(8, 15), 40);
      return `${n}\n${Array.from({ length: n }, () => { const s = r.int(0, 40); return `${s} ${r.int(s + 1, s + 12)}`; }).join('\n')}`;
    },
    edges: ['1\n0 1', '2\n1 3\n3 5', '3\n1 10\n2 9\n3 8'],
    solve: (input) => {
      const l = L(input); const n = Number(l[0]); const ev = [];
      for (const [s, e] of l.slice(1, n + 1).map(N)) { ev.push([s, 1]); ev.push([e, -1]); }
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let cur = 0, best = 0; for (const [, d] of ev) { cur += d; best = Math.max(best, cur); }
      return String(best);
    },
    brute: (input) => { const l = L(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(N); let best = 0; for (const [t] of iv) best = Math.max(best, iv.filter(([s, e]) => s <= t && t < e).length); return String(best); },
    stories: [
      () => ({
        title: 'Platforms needed',
        statement: 'n trains arrive and depart at a station; train i occupies a platform from minute a[i] to minute d[i] (it leaves at d[i], and another train can use the platform from that minute). What is the minimum number of platforms needed?',
        inputFormat: 'First line: n. Next n lines: arrival and departure minute.',
        outputFormat: 'One integer.',
        hint: 'The most trains present at once: maximum overlap.',
      }),
      () => ({
        title: 'Hospital beds',
        statement: 'n patients are admitted on day a[i] and discharged on day d[i] (the bed is free again on day d[i]). What is the smallest number of beds the ward needs?',
        inputFormat: 'First line: n. Next n lines: admission and discharge day.',
        outputFormat: 'One integer.',
        hint: 'Maximum number of stays overlapping at one time.',
      }),
      () => ({
        title: 'Parking slots',
        statement: 'n cars use a parking lot; car i arrives at minute a[i] and leaves at minute d[i]. A slot freed at minute t can be used by a car arriving at minute t. How many slots does the lot need so no car waits?',
        inputFormat: 'First line: n. Next n lines: a and d.',
        outputFormat: 'One integer.',
        hint: 'Maximum overlap of intervals.',
      }),
      () => ({
        title: 'Maximum overlapping intervals',
        statement: 'Given n half-open intervals [start, end), print the largest number of intervals that overlap at any single point.',
        inputFormat: 'First line: n. Next n lines: start and end.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Graphs
  {
    id: 'drill-grid-bfs', topic: 'Graphs', companyTier: 'C', companyTags: PRODUCT,
    technique: 'breadth-first search (BFS) on a grid',
    constraints: '1 ≤ rows, columns ≤ 1000',
    explain: 'Each open cell is a node connected to its up, down, left and right neighbours. BFS from S explores cells in order of distance, so the first time it reaches E gives the fewest moves. Mark cells as visited when you queue them so none is processed twice. If E is never reached, print −1. O(rows × columns). DFS does not give the shortest path.',
    gen(r, size) {
      const R = by(size, r.int(2, 4), r.int(5, 8), 12), C = by(size, r.int(2, 4), r.int(5, 8), 12);
      const g = Array.from({ length: R }, () => Array.from({ length: C }, () => (r.next() < 0.28 ? '#' : '.')));
      const cells = []; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) cells.push([i, j]);
      const [s, e] = r.shuffle(cells).slice(0, 2);
      g[s[0]][s[1]] = 'S'; g[e[0]][e[1]] = 'E';
      return `${R} ${C}\n${g.map((row) => row.join('')).join('\n')}`;
    },
    edges: ['1 2\nSE', '1 3\nS#E', '3 3\nS..\n##.\nE..'],
    solve: (input) => {
      const l = L(input); const [R, C] = N(l[0]); const g = l.slice(1, R + 1);
      let s; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (g[i][j] === 'S') s = [i, j];
      const dist = Array.from({ length: R }, () => new Array(C).fill(-1)); dist[s[0]][s[1]] = 0; const q = [s];
      for (let h = 0; h < q.length; h++) {
        const [x, y] = q[h]; if (g[x][y] === 'E') return String(dist[x][y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] !== '#' && dist[a][b] < 0) { dist[a][b] = dist[x][y] + 1; q.push([a, b]); } }
      }
      return '-1';
    },
    // Relax every cell's distance from its neighbours until nothing changes.
    brute: (input) => {
      const l = L(input); const [R, C] = N(l[0]); const g = l.slice(1, R + 1); const INF = 1e9;
      const d = g.map((row) => [...row].map((c) => (c === 'S' ? 0 : INF)));
      let changed = true;
      while (changed) {
        changed = false;
        for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
          if (g[i][j] === '#') continue;
          for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] !== '#' && d[a][b] + 1 < d[i][j]) { d[i][j] = d[a][b] + 1; changed = true; }
        }
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (g[i][j] === 'E') return String(d[i][j] >= INF ? -1 : d[i][j]);
      return '?';
    },
    stories: [
      () => ({
        title: 'Warehouse robot',
        statement: 'A robot moves through a warehouse grid one cell at a time (up, down, left or right). Shelves (#) block it; open floor is "."; it starts at S and must reach the packing desk E. Print the fewest moves needed, or -1 if E cannot be reached.',
        inputFormat: 'First line: rows and columns. Next lines: the grid using S, E, . and #.',
        outputFormat: 'One integer.',
        hint: 'Fewest moves on a grid with equal-cost steps: BFS.',
      }),
      () => ({
        title: 'Delivery through blocked streets',
        statement: 'A city is a grid of blocks. Some blocks are closed for construction (#). A delivery rider starts at S and must reach the customer at E, moving one block at a time in four directions. What is the shortest route length in blocks? Print -1 if there is no route.',
        inputFormat: 'First line: rows and columns. Next lines: the city grid.',
        outputFormat: 'One integer.',
        hint: 'Shortest path in an unweighted grid.',
      }),
      () => ({
        title: 'Maze escape',
        statement: 'In a maze game, walls are # and paths are ".". Starting from S, find the minimum number of steps (up, down, left, right) to reach the exit E, or print -1 if the exit is unreachable.',
        inputFormat: 'First line: rows and columns. Next lines: the maze.',
        outputFormat: 'One integer.',
        hint: 'BFS for the shortest path.',
      }),
      () => ({
        title: 'Shortest path in a grid',
        statement: 'Given a grid with a start S, an end E, open cells "." and blocked cells #, print the minimum number of 4-directional moves from S to E, or -1 if impossible.',
        inputFormat: 'First line: rows and columns. Next lines: the grid.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-components', topic: 'Graphs', companyTier: 'B', companyTags: MIDP,
    technique: 'counting connected components (BFS/DFS or union-find)',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    explain: 'Treat it as a graph: people, computers or cities are nodes and each pair given is an edge. Start a BFS or DFS from every node not yet visited; each start finds one new group. The number of starts is the answer. O(n + m). Union-find works just as well. Nodes with no edges are groups of one.',
    gen(r, size) {
      const n = by(size, r.int(2, 6), r.int(10, 20), 60), m = by(size, r.int(0, 4), r.int(5, 15), 50);
      return `${n} ${m}${Array.from({ length: m }, () => `\n${r.int(1, n)} ${r.int(1, n)}`).join('')}`;
    },
    edges: ['1 0', '3 0', '3 2\n1 2\n2 3'],
    solve: (input) => {
      const l = L(input); const [n, m] = N(l[0]); const adj = Array.from({ length: n + 1 }, () => []);
      for (let i = 0; i < m; i++) { const [u, v] = N(l[1 + i]); adj[u].push(v); adj[v].push(u); }
      const seen = new Array(n + 1).fill(false); let c = 0;
      for (let s = 1; s <= n; s++) { if (seen[s]) continue; c++; seen[s] = true; const q = [s]; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (!seen[v]) { seen[v] = true; q.push(v); } }
      return String(c);
    },
    brute: (input) => {
      const l = L(input); const [n, m] = N(l[0]); const p = Array.from({ length: n + 1 }, (_, i) => i);
      const f = (x) => (p[x] === x ? x : (p[x] = f(p[x])));
      for (let i = 0; i < m; i++) { const [u, v] = N(l[1 + i]); p[f(u)] = f(v); }
      const roots = new Set(); for (let i = 1; i <= n; i++) roots.add(f(i)); return String(roots.size);
    },
    stories: [
      () => ({
        title: 'Friend circles',
        statement: 'There are n students numbered 1 to n, and m pairs of them are friends. A friend circle is a group connected through friendships (friends of friends count). How many friend circles are there?',
        inputFormat: 'First line: n and m. Next m lines: two students who are friends.',
        outputFormat: 'One integer.',
        hint: 'Groups connected through pairs: connected components.',
      }),
      () => ({
        title: 'Network clusters',
        statement: 'A lab has n computers numbered 1 to n and m cables, each joining two computers. Computers that can reach each other through cables form a cluster. Print the number of clusters.',
        inputFormat: 'First line: n and m. Next m lines: the two computers each cable joins.',
        outputFormat: 'One integer.',
        hint: 'Count connected components.',
      }),
      () => ({
        title: 'Regions connected by road',
        statement: 'A state has n towns and m two-way roads. Towns you can travel between by road form one region. How many regions are there?',
        inputFormat: 'First line: n and m. Next m lines: the two towns each road connects.',
        outputFormat: 'One integer.',
        hint: 'Connected components of a graph.',
      }),
      () => ({
        title: 'Number of connected components',
        statement: 'Given an undirected graph with n nodes (1 to n) and m edges, print the number of connected components.',
        inputFormat: 'First line: n and m. Next m lines: u and v.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },

  // ---------------------------------------------------------------- Dynamic programming
  {
    id: 'drill-coin-change', topic: 'Dynamic Programming', companyTier: 'C', companyTags: PRODUCT,
    technique: 'dynamic programming over amounts',
    constraints: '1 ≤ n ≤ 12, 0 ≤ amount ≤ 10^4, 1 ≤ denomination ≤ 10^4',
    explain: 'Let best[x] be the fewest pieces that make exactly x, with best[0] = 0. For every x from 1 up, best[x] = 1 + the minimum of best[x − d] over denominations d ≤ x. If best[amount] was never reached, print −1. O(amount × n). Always taking the largest denomination first (greedy) can give the wrong answer.',
    gen(r, size) {
      const k = by(size, r.int(1, 3), r.int(2, 4), r.int(3, 5)); const d = [...new Set(arr(r, k, 2, 12))];
      return `${d.length} ${by(size, r.int(0, 20), r.int(10, 60), r.int(50, 200))}\n${d.join(' ')}`;
    },
    edges: ['1 0\n5', '1 3\n2', '3 6\n1 3 4'],
    solve: (input) => {
      const l = L(input); const [, amt] = N(l[0]); const d = N(l[1]); const b = new Array(amt + 1).fill(Infinity); b[0] = 0;
      for (let x = 1; x <= amt; x++) for (const c of d) if (c <= x && b[x - c] + 1 < b[x]) b[x] = b[x - c] + 1;
      return String(b[amt] === Infinity ? -1 : b[amt]);
    },
    brute: (input) => {
      const l = L(input); const [, amt] = N(l[0]); const d = N(l[1]); if (amt === 0) return '0';
      let front = new Set([0]); const seen = new Set([0]);
      for (let s = 1; front.size; s++) { const next = new Set(); for (const v of front) for (const c of d) { const w = v + c; if (w === amt) return String(s); if (w < amt && !seen.has(w)) { seen.add(w); next.add(w); } } front = next; }
      return '-1';
    },
    stories: [
      () => ({
        title: 'Fewest notes from the ATM',
        statement: 'An ATM holds notes of n different values (unlimited of each). Print the fewest notes needed to pay out exactly A rupees, or -1 if it cannot be done exactly.',
        inputFormat: 'First line: n and A. Second line: the n note values.',
        outputFormat: 'One integer.',
        hint: 'Fewest pieces that add up to an exact total: coin change DP.',
      }),
      () => ({
        title: 'Postage stamps',
        statement: 'A post office sells stamps of n denominations (unlimited stock). A parcel needs postage of exactly P rupees. What is the smallest number of stamps that adds up to exactly P? Print -1 if impossible.',
        inputFormat: 'First line: n and P. Second line: the n denominations.',
        outputFormat: 'One integer.',
        hint: 'Minimum coins for an exact amount.',
      }),
      () => ({
        title: 'Minimum coins',
        statement: 'Given coin denominations with unlimited supply and an amount, print the fewest coins that make the amount exactly, or -1.',
        inputFormat: 'First line: n and amount. Second line: n denominations.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-stairs', topic: 'Dynamic Programming', companyTier: 'B', companyTags: MID,
    technique: 'counting with dynamic programming',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ k ≤ 100. Print the answer modulo 1,000,000,007.',
    explain: 'Let ways[i] be the number of ways to reach step i, with ways[0] = 1. You reach step i from any of the k steps below it, so ways[i] = ways[i − 1] + … + ways[i − k] (skipping negative indices). Take everything modulo 1,000,000,007 as you go. O(n × k), or O(n) with a running window sum. Plain recursion repeats the same work exponentially.',
    gen(r, size) { return `${by(size, r.int(1, 8), r.int(15, 40), r.int(200, 1000))} ${r.int(1, by(size, 3, 5, 8))}`; },
    edges: ['1 1', '3 2', '4 3'],
    solve: (input) => {
      const [n, k] = N(input); const M = 1000000007; const w = new Array(n + 1).fill(0); w[0] = 1;
      for (let i = 1; i <= n; i++) for (let j = 1; j <= k && j <= i; j++) w[i] = (w[i] + w[i - j]) % M;
      return String(w[n]);
    },
    // Push counts forward from each step instead of pulling them in.
    brute: (input) => {
      const [n, k] = N(input); const M = 1000000007; const w = new Array(n + 1).fill(0); w[0] = 1;
      for (let i = 0; i < n; i++) for (let j = 1; j <= k; j++) if (i + j <= n) w[i + j] = (w[i + j] + w[i]) % M;
      return String(w[n]);
    },
    stories: [
      () => ({
        title: 'Climbing the staircase',
        statement: 'A staircase has n steps. Each move, you climb between 1 and k steps. In how many different ways can you reach the top? Print the answer modulo 1,000,000,007.',
        inputFormat: 'One line: n and k.',
        outputFormat: 'One integer.',
        hint: 'Count ways by building on smaller staircases: DP.',
      }),
      () => ({
        title: 'Tiling a garden path',
        statement: 'A garden path is n units long. You have unlimited tiles of every length from 1 to k units. In how many ordered ways can you tile the path exactly? Print the answer modulo 1,000,000,007.',
        inputFormat: 'One line: n and k.',
        outputFormat: 'One integer.',
        hint: 'Same as climbing stairs with steps 1..k.',
      }),
      () => ({
        title: 'Count ordered sums',
        statement: 'Count the ordered ways to write n as a sum of integers between 1 and k (for example, for n = 3 and k = 2: 1+1+1, 1+2, 2+1). Print the count modulo 1,000,000,007.',
        inputFormat: 'One line: n and k.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
  {
    id: 'drill-knapsack', topic: 'Dynamic Programming', companyTier: 'C', companyTags: PRODUCT,
    technique: '0/1 knapsack dynamic programming',
    constraints: '1 ≤ n ≤ 100, 0 ≤ W ≤ 10^4, 1 ≤ weight ≤ 10^4, 0 ≤ value ≤ 10^6',
    explain: 'Let best[c] be the most value achievable with capacity c. For each item, go through capacities from W down to the item\'s weight and set best[c] = max(best[c], best[c − weight] + value). Going downwards makes sure each item is used at most once. O(n × W). Picking items by best value-per-weight (greedy) fails for 0/1 choices.',
    gen(r, size) {
      const n = by(size, r.int(1, 4), r.int(5, 8), 12);
      return `${n} ${r.int(0, by(size, 10, 30, 50))}\n${arr(r, n, 1, by(size, 6, 12, 15)).join(' ')}\n${arr(r, n, 0, 40).join(' ')}`;
    },
    edges: ['1 0\n5\n10', '1 5\n5\n10', '3 4\n1 3 4\n15 20 30'],
    solve: (input) => {
      const l = L(input); const [n, W] = N(l[0]); const w = N(l[1]), v = N(l[2]); const b = new Array(W + 1).fill(0);
      for (let i = 0; i < n; i++) for (let c = W; c >= w[i]; c--) b[c] = Math.max(b[c], b[c - w[i]] + v[i]);
      return String(b[W]);
    },
    brute: (input) => {
      const l = L(input); const [n, W] = N(l[0]); const w = N(l[1]), v = N(l[2]); let best = 0;
      for (let mask = 0; mask < 1 << n; mask++) { let tw = 0, tv = 0; for (let i = 0; i < n; i++) if (mask & (1 << i)) { tw += w[i]; tv += v[i]; } if (tw <= W) best = Math.max(best, tv); }
      return String(best);
    },
    stories: [
      () => ({
        title: 'Packing for a trek',
        statement: 'Your rucksack holds at most W kg. There are n items, each with a weight and a usefulness score; you can take each item once or leave it. Print the highest total usefulness you can carry.',
        inputFormat: 'First line: n and W. Second line: n weights. Third line: n usefulness scores.',
        outputFormat: 'One integer.',
        hint: 'Take-or-leave items under a weight limit: 0/1 knapsack.',
      }),
      () => ({
        title: 'Projects on a budget',
        statement: 'A club has a budget of W thousand rupees. There are n possible projects, each with a cost and an expected benefit, and each can be chosen at most once. Print the highest total benefit within the budget.',
        inputFormat: 'First line: n and W. Second line: n costs. Third line: n benefits.',
        outputFormat: 'One integer.',
        hint: 'Choose a subset under a budget to maximise value: knapsack.',
      }),
      () => ({
        title: 'Loading a cargo plane',
        statement: 'A cargo plane can carry at most W tonnes. n containers each have a weight and a delivery fee. Choose which containers to load (each fully or not at all) to earn the most. Print the maximum total fee.',
        inputFormat: 'First line: n and W. Second line: n weights. Third line: n fees.',
        outputFormat: 'One integer.',
        hint: '0/1 knapsack.',
      }),
      () => ({
        title: '0/1 knapsack',
        statement: 'Given n items with weights and values and a capacity W, choose a subset with total weight at most W and maximum total value. Print that value.',
        inputFormat: 'First line: n and W. Second line: n weights. Third line: n values.',
        outputFormat: 'One integer.',
        hint: 'The plain version of the pattern.',
      }),
    ],
  },
];

module.exports = families;
