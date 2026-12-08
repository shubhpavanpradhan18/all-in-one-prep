// DSA core batch 2: sorting, binary search, linked lists, recursion and
// backtracking. Mostly Tier B, the level of Infosys SP/DSE, TCS Digital,
// Accenture Advanced ASE and first product-company rounds. 26 problems.
//
// Linked-list problems give the list as values on one line (stdin can't
// carry pointers). An array solution will pass the judge, but interviewers
// expect the pointer technique, so the explanations teach that.

const { problem, lines, nums, rand, randArray, randWord, SERVICE, MID, PRODUCT } = require('./dsaHelpers');

const MIDP = [...MID, ...PRODUCT];
const listOut = (a) => (a.length ? a.join(' ') : 'EMPTY');

// ============================ Sorting (5) ============================
const sorting = [
  problem({
    title: 'Sort 0s, 1s and 2s',
    topic: 'Sorting', companyTier: 'A', companyTags: SERVICE,
    statement: 'An array contains only 0s, 1s and 2s. Sort it in a single pass without using a library sort function.',
    inputFormat: 'First line: n. Second line: n values, each 0, 1 or 2.',
    outputFormat: 'The sorted array, space-separated.',
    constraints: '1 ≤ n ≤ 10^6',
    tests: [
      { input: '6\n2 0 2 1 1 0', expectedOutput: '0 0 1 1 2 2' },
      { input: '1\n1', expectedOutput: '1' },
      { input: '3\n2 2 2', expectedOutput: '2 2 2' },
      { input: '5\n1 0 1 0 1', expectedOutput: '0 0 1 1 1' },
    ],
    exampleCount: 1,
    explanation: 'Dutch national flag algorithm: keep three pointers: low (next place for a 0), mid (current element) and high (next place for a 2). A 0 is swapped to low, a 2 is swapped to high (without moving mid, since the swapped-in value is unchecked), and a 1 is left in place. One pass, O(n), O(1) space. Counting the 0s, 1s and 2s and rewriting the array is also O(n), but takes two passes.',
    solve: (input) => {
      const a = nums(lines(input)[1]); let lo = 0, mid = 0, hi = a.length - 1;
      while (mid <= hi) {
        if (a[mid] === 0) { [a[lo], a[mid]] = [a[mid], a[lo]]; lo++; mid++; }
        else if (a[mid] === 1) mid++;
        else { [a[mid], a[hi]] = [a[hi], a[mid]]; hi--; }
      }
      return a.join(' ');
    },
    brute: (input) => nums(lines(input)[1]).sort((x, y) => x - y).join(' '),
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, 0, 2).join(' ')}`; },
  }),
  problem({
    title: 'Merit list',
    topic: 'Sorting', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the merit list for a class: students sorted by marks from highest to lowest. Students with equal marks are listed in alphabetical order of name.',
    inputFormat: 'First line: n. Next n lines: a name (one word) and marks.',
    outputFormat: 'n lines: name and marks, in merit order.',
    constraints: '1 ≤ n ≤ 10^5, names are distinct lowercase words, 0 ≤ marks ≤ 100',
    tests: [
      { input: '4\nriya 88\naman 92\nzoya 88\nkabir 75', expectedOutput: 'aman 92\nriya 88\nzoya 88\nkabir 75' },
      { input: '1\nsolo 50', expectedOutput: 'solo 50' },
      { input: '3\nc 10\nb 10\na 10', expectedOutput: 'a 10\nb 10\nc 10' },
      { input: '3\nx 0\ny 100\nz 50', expectedOutput: 'y 100\nz 50\nx 0' },
    ],
    exampleCount: 1,
    explanation: 'Sort with a comparator that compares marks first (descending) and, only when marks are equal, names (ascending). O(n log n). The classic slip is sorting by marks alone, leaving ties in their input order.',
    solve: (input) => {
      const l = lines(input); const rows = l.slice(1, Number(l[0]) + 1).map((r) => { const [name, m] = r.split(/\s+/); return { name, m: Number(m) }; });
      rows.sort((a, b) => b.m - a.m || (a.name < b.name ? -1 : 1));
      return rows.map((r) => `${r.name} ${r.m}`).join('\n');
    },
    brute: (input) => {
      // Insertion sort with the same rule, written out by hand.
      const l = lines(input); const rows = l.slice(1, Number(l[0]) + 1).map((r) => r.split(/\s+/));
      const before = (a, b) => Number(a[1]) > Number(b[1]) || (Number(a[1]) === Number(b[1]) && a[0] < b[0]);
      for (let i = 1; i < rows.length; i++) { let j = i; while (j > 0 && before(rows[j], rows[j - 1])) { [rows[j], rows[j - 1]] = [rows[j - 1], rows[j]]; j--; } }
      return rows.map((r) => `${r[0]} ${Number(r[1])}`).join('\n');
    },
    randomInput: () => {
      const n = rand(1, 7); const names = new Set(); while (names.size < n) names.add(randWord(rand(1, 3), 'abcd'));
      return `${n}\n${[...names].map((nm) => `${nm} ${rand(0, 4) * 10}`).join('\n')}`;
    },
  }),
  problem({
    title: 'Sort by frequency',
    topic: 'Sorting', companyTier: 'B', companyTags: MID,
    statement: 'Sort the array so that values appearing more often come first. Values with the same frequency are ordered from smallest to largest. Print every element, repeated as many times as it appears.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'n space-separated integers.',
    constraints: '1 ≤ n ≤ 10^5, −10^9 ≤ value ≤ 10^9',
    tests: [
      { input: '9\n5 5 4 6 4 4 2 2 5', expectedOutput: '4 4 4 5 5 5 2 2 6' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '4\n3 1 2 4', expectedOutput: '1 2 3 4' },
      { input: '5\n-1 -1 2 2 0', expectedOutput: '-1 -1 2 2 0' },
    ],
    exampleCount: 1,
    explanation: 'Count frequencies with a hash map, then sort the distinct values by (frequency descending, value ascending) and print each value as many times as it appears. O(n log n). Sorting the full array with a comparator that looks up frequencies also works.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const f = new Map(); for (const x of a) f.set(x, (f.get(x) || 0) + 1);
      return [...f.keys()].sort((x, y) => f.get(y) - f.get(x) || x - y).flatMap((x) => Array(f.get(x)).fill(x)).join(' ');
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const cnt = (x) => a.filter((y) => y === x).length;
      return [...a].sort((x, y) => cnt(y) - cnt(x) || x - y).join(' ');
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -2, 4).join(' ')}`; },
  }),
  problem({
    title: 'Count inversions',
    topic: 'Sorting', companyTier: 'C', companyTags: MIDP,
    statement: 'An inversion is a pair of positions i < j with a[i] > a[j]. It measures how far an array is from sorted. Count the inversions. n can be up to 10^5, so an O(n²) solution is too slow.',
    inputFormat: 'First line: n. Second line: n integers.',
    outputFormat: 'One integer (it may exceed 32 bits).',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ value ≤ 10^9',
    tests: [
      { input: '5\n2 4 1 3 5', expectedOutput: '3' },
      { input: '5\n5 4 3 2 1', expectedOutput: '10' },
      { input: '1\n9', expectedOutput: '0' },
      { input: '4\n2 2 2 2', expectedOutput: '0' },
    ],
    exampleCount: 2,
    explanation: 'Modify merge sort. While merging two sorted halves, whenever an element from the right half is placed before remaining elements of the left half, it forms an inversion with every one of them: add (number of left elements remaining). O(n log n). Equal values are not inversions, so take from the left half on ties. Use a 64-bit counter: a reversed array of 10^5 has about 5 × 10^9 inversions.',
    solve: (input) => {
      const a = nums(lines(input)[1]); let inv = 0;
      const sort = (lo, hi) => {
        if (hi - lo < 2) return; const mid = (lo + hi) >> 1; sort(lo, mid); sort(mid, hi);
        const merged = []; let i = lo, j = mid;
        while (i < mid && j < hi) { if (a[i] <= a[j]) merged.push(a[i++]); else { merged.push(a[j++]); inv += mid - i; } }
        while (i < mid) merged.push(a[i++]); while (j < hi) merged.push(a[j++]);
        for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
      };
      sort(0, a.length);
      return String(inv);
    },
    brute: (input) => { const a = nums(lines(input)[1]); let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++; return String(c); },
    randomInput: () => { const n = rand(1, 12); return `${n}\n${randArray(n, 1, 6).join(' ')}`; },
  }),
  problem({
    title: 'Largest number from the pieces',
    topic: 'Sorting', companyTier: 'B', companyTags: MIDP,
    statement: 'Arrange the given non-negative integers side by side to form the largest possible number. Print it as a string (it can be very long).',
    inputFormat: 'First line: n. Second line: n non-negative integers.',
    outputFormat: 'The largest number.',
    constraints: '1 ≤ n ≤ 10^4, 0 ≤ value ≤ 10^9',
    tests: [
      { input: '5\n3 30 34 5 9', expectedOutput: '9534330' },
      { input: '2\n10 2', expectedOutput: '210' },
      { input: '3\n0 0 0', expectedOutput: '0' },
      { input: '3\n121 12 1', expectedOutput: '121211' },
    ],
    exampleCount: 2,
    explanation: 'Sort the numbers as strings with a custom rule: put a before b when a + b > b + a (as strings). Then join them. "3" vs "30" compares "330" and "303", so 3 goes first. Sorting by plain string or numeric value gets these cases wrong. If the result starts with 0, every number was 0, so print just "0". O(n log n × length).',
    solve: (input) => {
      const s = nums(lines(input)[1]).map(String).sort((a, b) => ((b + a) > (a + b) ? 1 : (b + a) < (a + b) ? -1 : 0)).join('');
      return s[0] === '0' ? '0' : s;
    },
    brute: (input) => {
      const a = nums(lines(input)[1]).map(String); let best = null;
      const go = (pre, rest) => {
        if (!rest.length) { if (best === null || pre.length > best.length || (pre.length === best.length && pre > best)) best = pre; return; }
        rest.forEach((x, i) => go(pre + x, rest.filter((_, j) => j !== i)));
      };
      go('', a);
      return best.replace(/^0+(?=.)/, '');
    },
    randomInput: () => { const n = rand(1, 5); return `${n}\n${Array.from({ length: n }, () => [0, rand(1, 9), rand(10, 99), rand(1, 3) * 10, rand(100, 130)][rand(0, 4)]).join(' ')}`; },
  }),
];

// ============================ Binary search (7) ============================
const binarySearch = [
  problem({
    title: 'Find the first position',
    topic: 'Binary Search', companyTier: 'A', companyTags: SERVICE,
    statement: 'Given a sorted array and a target, print the index (0-based) of the first occurrence of the target, or -1 if it is not present. Use binary search.',
    inputFormat: 'First line: n and target. Second line: n integers in non-decreasing order.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^6, −10^9 ≤ values, target ≤ 10^9',
    tests: [
      { input: '7 5\n1 3 5 5 5 8 9', expectedOutput: '2' },
      { input: '4 6\n1 2 3 4', expectedOutput: '-1' },
      { input: '1 7\n7', expectedOutput: '0' },
      { input: '5 1\n1 1 1 1 1', expectedOutput: '0' },
    ],
    exampleCount: 2,
    explanation: 'Binary search for the leftmost position whose value is ≥ target (lo = 0, hi = n; if a[mid] < target move lo to mid + 1, else hi = mid). If that position holds the target, it is the answer; otherwise print −1. O(log n). Stopping at the first match you hit is a bug: it may not be the first occurrence.',
    solve: (input) => {
      const l = lines(input); const [n, t] = nums(l[0]); const a = nums(l[1]); let lo = 0, hi = n;
      while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; }
      return String(lo < n && a[lo] === t ? lo : -1);
    },
    brute: (input) => { const l = lines(input); const [, t] = nums(l[0]); return String(nums(l[1]).indexOf(t)); },
    randomInput: () => { const n = rand(1, 9); return `${n} ${rand(0, 6)}\n${randArray(n, 0, 6).sort((x, y) => x - y).join(' ')}`; },
  }),
  problem({
    title: 'First and last position',
    topic: 'Binary Search', companyTier: 'B', companyTags: MIDP,
    statement: 'Given a sorted array and a target, print the first and last index (0-based) where the target appears, or "-1 -1" if it does not appear. Your solution should be O(log n).',
    inputFormat: 'First line: n and target. Second line: n integers in non-decreasing order.',
    outputFormat: 'Two integers.',
    constraints: '1 ≤ n ≤ 10^6',
    tests: [
      { input: '6 8\n5 7 7 8 8 10', expectedOutput: '3 4' },
      { input: '6 6\n5 7 7 8 8 10', expectedOutput: '-1 -1' },
      { input: '1 1\n1', expectedOutput: '0 0' },
      { input: '4 2\n2 2 2 2', expectedOutput: '0 3' },
    ],
    exampleCount: 2,
    explanation: 'Run two binary searches: one for the first index with value ≥ target, one for the first index with value > target. If the first one holds the target, the answer is that index and (second − 1). Finding one occurrence and then scanning outwards is O(n) in the worst case (all equal values).',
    solve: (input) => {
      const l = lines(input); const [n, t] = nums(l[0]); const a = nums(l[1]);
      const bound = (strict) => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (strict ? a[m] <= t : a[m] < t) lo = m + 1; else hi = m; } return lo; };
      const f = bound(false); return f < n && a[f] === t ? `${f} ${bound(true) - 1}` : '-1 -1';
    },
    brute: (input) => { const l = lines(input); const [, t] = nums(l[0]); const a = nums(l[1]); return `${a.indexOf(t)} ${a.lastIndexOf(t)}`; },
    randomInput: () => { const n = rand(1, 9); return `${n} ${rand(0, 5)}\n${randArray(n, 0, 5).sort((x, y) => x - y).join(' ')}`; },
  }),
  problem({
    title: 'Search in a rotated sorted array',
    topic: 'Binary Search', companyTier: 'B', companyTags: MIDP,
    statement: 'A sorted array of distinct values was rotated at some unknown point (for example, 0 1 2 4 5 6 7 became 4 5 6 7 0 1 2). Print the index of the target, or -1 if it is not present, in O(log n) time.',
    inputFormat: 'First line: n and target. Second line: n distinct integers (a rotated sorted array).',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, values distinct',
    tests: [
      { input: '7 0\n4 5 6 7 0 1 2', expectedOutput: '4' },
      { input: '7 3\n4 5 6 7 0 1 2', expectedOutput: '-1' },
      { input: '1 1\n1', expectedOutput: '0' },
      { input: '5 5\n1 2 3 4 5', expectedOutput: '4' },
      { input: '2 1\n3 1', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'At every step, at least one half of [lo, hi] is sorted. Check which: if a[lo] ≤ a[mid], the left half is sorted, so the target is there exactly when a[lo] ≤ target < a[mid]; otherwise the right half is sorted, and you test a[mid] < target ≤ a[hi]. Discard the half that cannot contain the target. O(log n).',
    solve: (input) => {
      const l = lines(input); const [n, t] = nums(l[0]); const a = nums(l[1]); let lo = 0, hi = n - 1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1; if (a[m] === t) return String(m);
        if (a[lo] <= a[m]) { if (a[lo] <= t && t < a[m]) hi = m - 1; else lo = m + 1; }
        else if (a[m] < t && t <= a[hi]) lo = m + 1; else hi = m - 1;
      }
      return '-1';
    },
    brute: (input) => { const l = lines(input); const [, t] = nums(l[0]); return String(nums(l[1]).indexOf(t)); },
    randomInput: () => {
      const n = rand(1, 8); const base = [...new Set(randArray(n * 2, 0, 20))].sort((x, y) => x - y).slice(0, n); const k = rand(0, base.length - 1);
      const a = [...base.slice(k), ...base.slice(0, k)];
      return `${a.length} ${rand(0, 20)}\n${a.join(' ')}`;
    },
  }),
  problem({
    title: 'Minimum of a rotated sorted array',
    topic: 'Binary Search', companyTier: 'B', companyTags: MIDP,
    statement: 'A sorted array of distinct values has been rotated an unknown number of times. Print its smallest value in O(log n) time.',
    inputFormat: 'First line: n. Second line: n distinct integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, values distinct',
    tests: [
      { input: '5\n3 4 5 1 2', expectedOutput: '1' },
      { input: '7\n4 5 6 7 0 1 2', expectedOutput: '0' },
      { input: '4\n11 13 15 17', expectedOutput: '11' },
      { input: '1\n8', expectedOutput: '8' },
      { input: '2\n2 1', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'Compare the middle element with the last one. If a[mid] > a[hi], the drop (and the minimum) lies to the right of mid; otherwise it is at mid or to its left, so set hi = mid. When lo meets hi, that is the minimum. O(log n). Comparing with a[lo] instead fails when the array is not rotated at all.',
    solve: (input) => { const a = nums(lines(input)[1]); let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] > a[hi]) lo = m + 1; else hi = m; } return String(a[lo]); },
    brute: (input) => String(Math.min(...nums(lines(input)[1]))),
    randomInput: () => {
      const base = [...new Set(randArray(rand(1, 10), 0, 30))].sort((x, y) => x - y); const k = rand(0, base.length - 1);
      const a = [...base.slice(k), ...base.slice(0, k)]; return `${a.length}\n${a.join(' ')}`;
    },
  }),
  problem({
    title: 'Integer square root',
    topic: 'Binary Search', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the largest integer whose square is at most n, without using a built-in square root function.',
    inputFormat: 'One integer n.',
    outputFormat: 'One integer.',
    constraints: '0 ≤ n ≤ 10^12',
    tests: [
      { input: '8', expectedOutput: '2' },
      { input: '16', expectedOutput: '4' },
      { input: '0', expectedOutput: '0' },
      { input: '1', expectedOutput: '1' },
      { input: '1000000000000', expectedOutput: '1000000' },
      { input: '999999999999', expectedOutput: '999999' },
    ],
    exampleCount: 2,
    explanation: 'Binary search on the answer between 0 and n: if mid² ≤ n, mid is a candidate, so search higher; otherwise search lower. O(log n). With n up to 10^12, mid² needs 64-bit arithmetic. Floating-point sqrt can be off by one for large n, which is why interviewers ask for this.',
    solve: (input) => {
      const n = BigInt(input.trim()); let lo = 0n, hi = n, ans = 0n;
      while (lo <= hi) { const m = (lo + hi) / 2n; if (m * m <= n) { ans = m; lo = m + 1n; } else hi = m - 1n; }
      return String(ans);
    },
    brute: (input) => { const n = Number(input.trim()); let k = 0; while ((k + 1) * (k + 1) <= n) k++; return String(k); },
    randomInput: () => String(rand(0, 5000)),
  }),
  problem({
    title: 'Peak of a mountain array',
    topic: 'Binary Search', companyTier: 'B', companyTags: MIDP,
    statement: 'A mountain array strictly increases up to a peak and then strictly decreases. Print the index (0-based) of the peak in O(log n) time.',
    inputFormat: 'First line: n. Second line: n integers forming a mountain.',
    outputFormat: 'One integer.',
    constraints: '3 ≤ n ≤ 10^5; the peak is never at either end',
    tests: [
      { input: '4\n0 2 1 0', expectedOutput: '1' },
      { input: '5\n1 3 5 4 2', expectedOutput: '2' },
      { input: '3\n1 9 2', expectedOutput: '1' },
      { input: '6\n10 20 30 40 50 1', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Look at a[mid] and a[mid + 1]. If a[mid] < a[mid + 1] you are on the rising slope, so the peak is to the right (lo = mid + 1); otherwise you are on the falling slope or at the peak (hi = mid). When lo and hi meet, that index is the peak. O(log n).',
    solve: (input) => { const a = nums(lines(input)[1]); let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < a[m + 1]) lo = m + 1; else hi = m; } return String(lo); },
    brute: (input) => { const a = nums(lines(input)[1]); return String(a.indexOf(Math.max(...a))); },
    randomInput: () => {
      const up = rand(1, 5), down = rand(1, 5); const vals = [...new Set(randArray(20, 0, 60))].sort((x, y) => x - y);
      if (vals.length < up + down + 1) return '3\n1 5 2';
      const peak = vals[vals.length - 1]; const left = vals.slice(0, up); const right = vals.slice(up, up + down).reverse();
      return `${up + down + 1}\n${[...left, peak, ...right].join(' ')}`;
    },
  }),
  problem({
    title: 'Slowest eating speed',
    topic: 'Binary Search', companyTier: 'C', companyTags: MIDP,
    statement: 'There are n piles of bananas. Each hour you choose one pile and eat up to k bananas from it (if the pile has fewer, you finish it and wait for the hour to end). Find the smallest integer speed k that lets you finish every pile within h hours.',
    inputFormat: 'First line: n and h. Second line: n pile sizes.',
    outputFormat: 'One integer: the minimum speed.',
    constraints: '1 ≤ n ≤ h ≤ 10^9, n ≤ 10^4, 1 ≤ pile ≤ 10^9',
    tests: [
      { input: '4 8\n3 6 7 11', expectedOutput: '4' },
      { input: '5 5\n30 11 23 4 20', expectedOutput: '30' },
      { input: '5 6\n30 11 23 4 20', expectedOutput: '23' },
      { input: '1 10\n1', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'A faster speed never needs more hours, so the answer can be binary searched between 1 and the largest pile. For a speed k, the hours needed are the sum of ceil(pile / k). Find the smallest k whose hours are ≤ h. O(n log(max pile)). Trying every speed from 1 up is far too slow for piles up to 10^9.',
    solve: (input) => {
      const l = lines(input); const [, h] = nums(l[0]); const p = nums(l[1]);
      const hours = (k) => p.reduce((s, x) => s + Math.ceil(x / k), 0);
      let lo = 1, hi = Math.max(...p);
      while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (hours(m) <= h) hi = m; else lo = m + 1; }
      return String(lo);
    },
    brute: (input) => {
      const l = lines(input); const [, h] = nums(l[0]); const p = nums(l[1]);
      for (let k = 1; ; k++) if (p.reduce((s, x) => s + Math.ceil(x / k), 0) <= h) return String(k);
    },
    randomInput: () => { const n = rand(1, 6); return `${n} ${rand(n, n + 8)}\n${randArray(n, 1, 30).join(' ')}`; },
  }),
];

// ============================ Linked lists (7) ============================
const listInput = 'First line: n. Second line: the n node values from head to tail.';
const linkedLists = [
  problem({
    title: 'Reverse a linked list',
    topic: 'Linked List', companyTier: 'A', companyTags: SERVICE,
    statement: 'Build a singly linked list from the input values and reverse it in place. Print the values of the reversed list from head to tail.',
    inputFormat: listInput,
    outputFormat: 'The reversed list, space-separated.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '5\n1 2 3 4 5', expectedOutput: '5 4 3 2 1' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '2\n1 2', expectedOutput: '2 1' },
      { input: '4\n3 3 1 3', expectedOutput: '3 1 3 3' },
    ],
    explanation: 'Walk the list with three pointers: prev (starts as null), curr and next. For each node, save next, point curr.next back to prev, then move prev and curr forward one step. When curr is null, prev is the new head. O(n) time, O(1) extra space. Losing the rest of the list (by not saving next first) is the standard mistake.',
    solve: (input) => [...nums(lines(input)[1])].reverse().join(' '),
    brute: (input) => {
      // Real pointer reversal on node objects.
      let head = null; for (const v of nums(lines(input)[1]).reverse()) head = { v, next: head };
      let prev = null, cur = head; while (cur) { const nx = cur.next; cur.next = prev; prev = cur; cur = nx; }
      const out = []; for (let p = prev; p; p = p.next) out.push(p.v); return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Middle of a linked list',
    topic: 'Linked List', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the value of the middle node of a singly linked list. If there are two middle nodes, print the second one. Do it in one pass.',
    inputFormat: listInput,
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '5\n1 2 3 4 5', expectedOutput: '3' },
      { input: '6\n1 2 3 4 5 6', expectedOutput: '4' },
      { input: '1\n9', expectedOutput: '9' },
      { input: '2\n8 4', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Fast and slow pointers: move slow one node and fast two nodes at a time. When fast reaches the end, slow is at the middle (the second middle for even lengths). One pass, O(1) space, with no need to count the length first.',
    solve: (input) => { const a = nums(lines(input)[1]); return String(a[Math.floor(a.length / 2)]); },
    brute: (input) => {
      let head = null; for (const v of nums(lines(input)[1]).reverse()) head = { v, next: head };
      let slow = head, fast = head; while (fast && fast.next) { slow = slow.next; fast = fast.next.next; } return String(slow.v);
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Remove the k-th node from the end',
    topic: 'Linked List', companyTier: 'B', companyTags: MIDP,
    statement: 'Remove the k-th node from the end of a singly linked list (k = 1 is the last node) and print the resulting list, or EMPTY if no nodes remain. Do it in one pass.',
    inputFormat: 'First line: n and k. Second line: the n node values from head to tail.',
    outputFormat: 'The remaining values, space-separated, or EMPTY.',
    constraints: '1 ≤ k ≤ n ≤ 10^5',
    tests: [
      { input: '5 2\n1 2 3 4 5', expectedOutput: '1 2 3 5' },
      { input: '1 1\n1', expectedOutput: 'EMPTY' },
      { input: '2 2\n1 2', expectedOutput: '2' },
      { input: '3 1\n4 5 6', expectedOutput: '4 5' },
    ],
    exampleCount: 2,
    explanation: 'Put a dummy node before the head. Move a fast pointer k steps ahead, then move fast and slow together until fast reaches the last node; slow is now just before the node to remove, so set slow.next = slow.next.next. The dummy node makes removing the head itself (k = n) work without a special case. One pass, O(1) space.',
    solve: (input) => { const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); a.splice(n - k, 1); return listOut(a); },
    brute: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); let head = null; for (const v of nums(l[1]).reverse()) head = { v, next: head };
      const dummy = { next: head }; let fast = dummy, slow = dummy;
      for (let i = 0; i < k; i++) fast = fast.next;
      while (fast.next) { fast = fast.next; slow = slow.next; }
      slow.next = slow.next.next;
      const out = []; for (let p = dummy.next; p; p = p.next) out.push(p.v); return listOut(out);
    },
    randomInput: () => { const n = rand(1, 8); return `${n} ${rand(1, n)}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Odd positions first',
    topic: 'Linked List', companyTier: 'B', companyTags: MID,
    statement: 'Rearrange a linked list so that all nodes at odd positions (1st, 3rd, 5th, …) come first, followed by all nodes at even positions, keeping the relative order within each group. Print the result.',
    inputFormat: listInput,
    outputFormat: 'The rearranged list, space-separated.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '5\n1 2 3 4 5', expectedOutput: '1 3 5 2 4' },
      { input: '6\n2 1 3 5 6 4', expectedOutput: '2 3 6 1 5 4' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '2\n9 8', expectedOutput: '9 8' },
    ],
    exampleCount: 2,
    explanation: 'This is about positions, not values. Keep two chains, odd and even: walk the list, linking odd.next = even.next and even.next = odd.next alternately, then attach the start of the even chain after the last odd node. O(n) time, O(1) space.',
    solve: (input) => { const a = nums(lines(input)[1]); return [...a.filter((_, i) => i % 2 === 0), ...a.filter((_, i) => i % 2 === 1)].join(' '); },
    brute: (input) => {
      let head = null; for (const v of nums(lines(input)[1]).reverse()) head = { v, next: head };
      if (head && head.next) { let odd = head, even = head.next; const evenHead = even; while (even && even.next) { odd.next = even.next; odd = odd.next; even.next = odd.next; even = even.next; } odd.next = evenHead; }
      const out = []; for (let p = head; p; p = p.next) out.push(p.v); return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Palindrome linked list',
    topic: 'Linked List', companyTier: 'B', companyTags: MIDP,
    statement: 'Print YES if the values of the singly linked list read the same forwards and backwards, otherwise NO. Aim for O(1) extra space.',
    inputFormat: listInput,
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '4\n1 2 2 1', expectedOutput: 'YES' },
      { input: '2\n1 2', expectedOutput: 'NO' },
      { input: '1\n5', expectedOutput: 'YES' },
      { input: '5\n1 2 3 2 1', expectedOutput: 'YES' },
      { input: '5\n1 2 3 1 2', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'Find the middle with fast and slow pointers, reverse the second half in place, then compare the first half with the reversed second half node by node. O(n) time, O(1) space. Copying the values into an array also works but uses O(n) space, and interviewers usually ask for the in-place version next.',
    solve: (input) => { const a = nums(lines(input)[1]); return a.join(',') === [...a].reverse().join(',') ? 'YES' : 'NO'; },
    brute: (input) => {
      let head = null; for (const v of nums(lines(input)[1]).reverse()) head = { v, next: head };
      let slow = head, fast = head; while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
      let prev = null; while (slow) { const nx = slow.next; slow.next = prev; prev = slow; slow = nx; }
      for (let a = head, b = prev; b; a = a.next, b = b.next) if (a.v !== b.v) return 'NO';
      return 'YES';
    },
    randomInput: () => {
      const n = rand(1, 7); const a = randArray(n, 0, 2);
      if (Math.random() < 0.5) for (let i = 0; i < n / 2; i++) a[n - 1 - i] = a[i];
      return `${n}\n${a.join(' ')}`;
    },
  }),
  problem({
    title: 'Reverse in groups of k',
    topic: 'Linked List', companyTier: 'C', companyTags: MIDP,
    statement: 'Reverse the nodes of a linked list k at a time. If the number of nodes left at the end is less than k, leave them as they are. Print the resulting list.',
    inputFormat: 'First line: n and k. Second line: the n node values from head to tail.',
    outputFormat: 'The resulting list, space-separated.',
    constraints: '1 ≤ k ≤ n ≤ 10^5',
    tests: [
      { input: '5 2\n1 2 3 4 5', expectedOutput: '2 1 4 3 5' },
      { input: '5 3\n1 2 3 4 5', expectedOutput: '3 2 1 4 5' },
      { input: '4 1\n1 2 3 4', expectedOutput: '1 2 3 4' },
      { input: '6 3\n1 2 3 4 5 6', expectedOutput: '3 2 1 6 5 4' },
    ],
    exampleCount: 2,
    explanation: 'Use a dummy node. Repeatedly check that k nodes remain ahead; if so, reverse exactly those k nodes (the same three-pointer reversal) and reconnect: the node before the group now points to the group\'s old last node, and the group\'s old first node points to whatever follows. Then move on to the next group. O(n) time, O(1) space. Forgetting to leave a short final group unreversed is the common error.',
    solve: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); const out = [];
      for (let i = 0; i < n; i += k) { const g = a.slice(i, i + k); out.push(...(g.length === k ? g.reverse() : g)); }
      return out.join(' ');
    },
    brute: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); let head = null; for (const v of nums(l[1]).reverse()) head = { v, next: head };
      const dummy = { next: head }; let groupPrev = dummy;
      for (;;) {
        let kth = groupPrev; for (let i = 0; i < k && kth; i++) kth = kth.next;
        if (!kth) break;
        const groupNext = kth.next; let prev = groupNext, cur = groupPrev.next;
        while (cur !== groupNext) { const nx = cur.next; cur.next = prev; prev = cur; cur = nx; }
        const first = groupPrev.next; groupPrev.next = kth; groupPrev = first;
      }
      const out = []; for (let p = dummy.next; p; p = p.next) out.push(p.v); return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 9); return `${n} ${rand(1, n)}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Add two numbers stored as lists',
    topic: 'Linked List', companyTier: 'B', companyTags: MIDP,
    statement: 'Two non-negative numbers are stored as linked lists of digits, with the least significant digit first (so 342 is stored as 2 4 3). Add them and print the sum in the same format.',
    inputFormat: 'First line: n and m (number of digits). Second line: the n digits of the first number. Third line: the m digits of the second number.',
    outputFormat: 'The digits of the sum, least significant first, space-separated.',
    constraints: '1 ≤ n, m ≤ 100, no leading zeros except the number 0 itself',
    tests: [
      { input: '3 3\n2 4 3\n5 6 4', expectedOutput: '7 0 8' },
      { input: '1 1\n0\n0', expectedOutput: '0' },
      { input: '7 4\n9 9 9 9 9 9 9\n9 9 9 9', expectedOutput: '8 9 9 9 0 0 0 1' },
      { input: '2 1\n1 8\n0', expectedOutput: '1 8' },
    ],
    exampleCount: 1,
    explanation: 'Walk both lists together, adding the two digits plus the carry; write (sum mod 10) to the new list and carry (sum div 10) forward. Continue while either list has digits or the carry is non-zero. O(n + m). Numbers can have 100 digits, so converting them to integers overflows in most languages; the leftover carry at the end (999 + 1) is the classic miss.',
    solve: (input) => {
      const l = lines(input); const a = nums(l[1]), b = nums(l[2]); const out = []; let c = 0;
      for (let i = 0; i < Math.max(a.length, b.length) || c; i++) { const s = (a[i] || 0) + (b[i] || 0) + c; out.push(s % 10); c = Math.floor(s / 10); }
      return out.join(' ');
    },
    brute: (input) => {
      const l = lines(input); const toBig = (d) => BigInt(d.slice().reverse().join(''));
      return String(toBig(nums(l[1])) + toBig(nums(l[2]))).split('').reverse().join(' ');
    },
    randomInput: () => {
      const num = () => { const n = rand(1, 6); const d = randArray(n, 0, 9); if (n > 1 && d[n - 1] === 0) d[n - 1] = rand(1, 9); return d; };
      const a = num(), b = num(); return `${a.length} ${b.length}\n${a.join(' ')}\n${b.join(' ')}`;
    },
  }),
];

// ============================ Recursion and backtracking (7) ============================
const recursion = [
  problem({
    title: 'Tower of Hanoi',
    topic: 'Recursion', companyTier: 'A', companyTags: SERVICE,
    statement: 'Move n disks from rod A to rod C using rod B, moving one disk at a time and never placing a larger disk on a smaller one. Print the minimum number of moves, then every move in order as "Move disk d from X to Y".',
    inputFormat: 'One integer n.',
    outputFormat: 'First line: the number of moves. Then one line per move.',
    constraints: '1 ≤ n ≤ 10',
    tests: [
      { input: '2', expectedOutput: '3\nMove disk 1 from A to B\nMove disk 2 from A to C\nMove disk 1 from B to C' },
      { input: '1', expectedOutput: '1\nMove disk 1 from A to C' },
      { input: '3', expectedOutput: '7\nMove disk 1 from A to C\nMove disk 2 from A to B\nMove disk 1 from C to B\nMove disk 3 from A to C\nMove disk 1 from B to A\nMove disk 2 from B to C\nMove disk 1 from A to C' },
      { input: '6', expectedOutput: null },
    ],
    exampleCount: 1,
    explanation: 'To move n disks from A to C: move the top n − 1 disks from A to B (using C), move disk n from A to C, then move the n − 1 disks from B to C (using A). The base case is one disk. The number of moves is 2^n − 1, the minimum possible. Trust the recursion instead of tracing every move by hand.',
    solve: (input) => {
      const n = Number(input.trim()); const moves = [];
      const go = (k, from, to, via) => { if (k === 0) return; go(k - 1, from, via, to); moves.push(`Move disk ${k} from ${from} to ${to}`); go(k - 1, via, to, from); };
      go(n, 'A', 'C', 'B'); return [moves.length, ...moves].join('\n');
    },
    // Iterative method: alternate moving disk 1 one step around a fixed cycle
    // with the only other legal move. Produces the same optimal sequence.
    brute: (input) => {
      const n = Number(input.trim()); const rods = { A: [], B: [], C: [] }; for (let d = n; d >= 1; d--) rods.A.push(d);
      const order = n % 2 === 0 ? ['A', 'B', 'C'] : ['A', 'C', 'B']; const moves = []; let pos = 0;
      const top = (r) => rods[r][rods[r].length - 1];
      const move = (x, y) => { const d = rods[x].pop(); rods[y].push(d); moves.push(`Move disk ${d} from ${x} to ${y}`); };
      for (let step = 1; step < 2 ** n; step++) {
        if (step % 2 === 1) { const from = order[pos], to = order[(pos + 1) % 3]; move(from, to); pos = (pos + 1) % 3; }
        else {
          const others = ['A', 'B', 'C'].filter((r) => r !== order[pos]); const [x, y] = others;
          if (!rods[x].length) move(y, x); else if (!rods[y].length) move(x, y); else if (top(x) < top(y)) move(x, y); else move(y, x);
        }
      }
      return [moves.length, ...moves].join('\n');
    },
    randomInput: () => String(rand(1, 7)),
  }),
  problem({
    title: 'All arrangements of a word',
    topic: 'Recursion', companyTier: 'B', companyTags: MID,
    statement: 'Given a word with distinct letters, print all of its permutations in dictionary (lexicographic) order, one per line.',
    inputFormat: 'One line: the word.',
    outputFormat: 'All permutations, one per line, in lexicographic order.',
    constraints: '1 ≤ length ≤ 7, distinct lowercase letters',
    tests: [
      { input: 'abc', expectedOutput: 'abc\nacb\nbac\nbca\ncab\ncba' },
      { input: 'a', expectedOutput: 'a' },
      { input: 'ba', expectedOutput: 'ab\nba' },
      { input: 'dcba', expectedOutput: null },
    ],
    exampleCount: 1,
    explanation: 'Sort the letters first. Then build each permutation recursively: at each position, try every unused letter in sorted order, mark it used, recurse, and unmark it (backtrack). Trying letters in sorted order makes the output come out in lexicographic order automatically. There are n! permutations, so the time is O(n × n!).',
    solve: (input) => {
      const s = [...input.trim()].sort(); const used = s.map(() => false); const out = [];
      const go = (cur) => { if (cur.length === s.length) { out.push(cur); return; } s.forEach((c, i) => { if (!used[i]) { used[i] = true; go(cur + c); used[i] = false; } }); };
      go(''); return out.join('\n');
    },
    // Repeated "next permutation" from the sorted start.
    brute: (input) => {
      const a = [...input.trim()].sort(); const out = [a.join('')];
      for (;;) {
        let i = a.length - 2; while (i >= 0 && a[i] >= a[i + 1]) i--; if (i < 0) break;
        let j = a.length - 1; while (a[j] <= a[i]) j--; [a[i], a[j]] = [a[j], a[i]];
        a.splice(i + 1, a.length, ...a.slice(i + 1).reverse()); out.push(a.join(''));
      }
      return out.join('\n');
    },
    randomInput: () => [...'abcdefg'].sort(() => Math.random() - 0.5).slice(0, rand(1, 5)).join(''),
  }),
  problem({
    title: 'Count subsets with a given sum',
    topic: 'Recursion', companyTier: 'B', companyTags: MID,
    statement: 'Count the subsets of the array (choosing elements by position) whose elements add up to exactly K. The empty subset counts when K is 0.',
    inputFormat: 'First line: n and K. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 20, −10^3 ≤ value ≤ 10^3, −10^4 ≤ K ≤ 10^4',
    tests: [
      { input: '4 5\n2 3 5 1', expectedOutput: '2' },
      { input: '3 0\n1 2 3', expectedOutput: '1' },
      { input: '3 2\n1 1 1', expectedOutput: '3' },
      { input: '4 0\n1 -1 2 -2', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Recurse over the elements: for each one, either include it (subtract it from the remaining target) or skip it. At the end of the array, count 1 if the remaining target is exactly 0. That explores all 2^n subsets, fine for n ≤ 20. Values can be negative, so you cannot stop early just because the running sum passed K.',
    solve: (input) => {
      const l = lines(input); const [n, K] = nums(l[0]); const a = nums(l[1]);
      const go = (i, rem) => (i === n ? (rem === 0 ? 1 : 0) : go(i + 1, rem - a[i]) + go(i + 1, rem));
      return String(go(0, K));
    },
    brute: (input) => {
      const l = lines(input); const [n, K] = nums(l[0]); const a = nums(l[1]); let c = 0;
      for (let mask = 0; mask < 1 << n; mask++) { let s = 0; for (let i = 0; i < n; i++) if (mask & (1 << i)) s += a[i]; if (s === K) c++; }
      return String(c);
    },
    randomInput: () => { const n = rand(1, 8); return `${n} ${rand(-3, 6)}\n${randArray(n, -3, 4).join(' ')}`; },
  }),
  problem({
    title: 'N-Queens: count the solutions',
    topic: 'Backtracking', companyTier: 'C', companyTags: MIDP,
    statement: 'Place n queens on an n × n chessboard so that no two attack each other (no two share a row, column or diagonal). Print how many different placements exist.',
    inputFormat: 'One integer n.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10',
    tests: [
      { input: '4', expectedOutput: '2' },
      { input: '1', expectedOutput: '1' },
      { input: '3', expectedOutput: '0' },
      { input: '8', expectedOutput: '92' },
    ],
    exampleCount: 2,
    explanation: 'Place queens row by row. For each row try every column, skipping columns and diagonals that are already attacked (keep three sets: columns, row − col and row + col). Recurse to the next row, then remove the queen (backtrack). When all n rows are filled, count one solution. Pruning attacked squares early is what makes this fast enough.',
    solve: (input) => {
      const n = Number(input.trim()); const cols = new Set(), d1 = new Set(), d2 = new Set(); let count = 0;
      const go = (r) => {
        if (r === n) { count++; return; }
        for (let c = 0; c < n; c++) {
          if (cols.has(c) || d1.has(r - c) || d2.has(r + c)) continue;
          cols.add(c); d1.add(r - c); d2.add(r + c); go(r + 1); cols.delete(c); d1.delete(r - c); d2.delete(r + c);
        }
      };
      go(0); return String(count);
    },
    // Try every column permutation and check the diagonals.
    brute: (input) => {
      const n = Number(input.trim()); let count = 0;
      const perm = (p, rest) => {
        if (!rest.length) { let ok = true; for (let i = 0; i < n && ok; i++) for (let j = i + 1; j < n; j++) if (Math.abs(p[i] - p[j]) === j - i) { ok = false; break; } if (ok) count++; return; }
        rest.forEach((x, i) => perm([...p, x], rest.filter((_, k) => k !== i)));
      };
      perm([], [...Array(n).keys()]); return String(count);
    },
    randomInput: () => String(rand(1, 7)),
  }),
  problem({
    title: 'Generate balanced parentheses',
    topic: 'Backtracking', companyTier: 'B', companyTags: MIDP,
    statement: 'Print every string of n pairs of parentheses that is balanced, in lexicographic order where "(" comes before ")".',
    inputFormat: 'One integer n.',
    outputFormat: 'All balanced strings, one per line.',
    constraints: '1 ≤ n ≤ 8',
    tests: [
      { input: '3', expectedOutput: '((()))\n(()())\n(())()\n()(())\n()()()' },
      { input: '1', expectedOutput: '()' },
      { input: '2', expectedOutput: '(())\n()()' },
      { input: '4', expectedOutput: null },
    ],
    exampleCount: 1,
    explanation: 'Build the string one character at a time. You may add "(" while fewer than n have been used, and ")" only while it would not close more than have been opened. Trying "(" before ")" gives lexicographic order. This never builds an invalid prefix, so it does far less work than generating all 2^(2n) strings and filtering.',
    solve: (input) => {
      const n = Number(input.trim()); const out = [];
      const go = (s, open, close) => { if (s.length === 2 * n) { out.push(s); return; } if (open < n) go(`${s}(`, open + 1, close); if (close < open) go(`${s})`, open, close + 1); };
      go('', 0, 0); return out.join('\n');
    },
    brute: (input) => {
      const n = Number(input.trim()); const out = [];
      for (let mask = 0; mask < 1 << (2 * n); mask++) {
        let s = '', bal = 0, ok = true;
        for (let i = 2 * n - 1; i >= 0; i--) { const c = mask & (1 << i) ? ')' : '('; s += c; bal += c === '(' ? 1 : -1; if (bal < 0) ok = false; }
        if (ok && bal === 0) out.push(s);
      }
      return out.join('\n');
    },
    randomInput: () => String(rand(1, 5)),
  }),
  problem({
    title: 'Phone keypad words',
    topic: 'Backtracking', companyTier: 'B', companyTags: MIDP,
    statement: 'On an old phone keypad, 2 = abc, 3 = def, 4 = ghi, 5 = jkl, 6 = mno, 7 = pqrs, 8 = tuv, 9 = wxyz. Given a string of digits from 2 to 9, print every letter combination the digits could represent, in lexicographic order.',
    inputFormat: 'One line: the digits.',
    outputFormat: 'All combinations, space-separated.',
    constraints: '1 ≤ length ≤ 6, digits 2–9 only',
    tests: [
      { input: '23', expectedOutput: 'ad ae af bd be bf cd ce cf' },
      { input: '2', expectedOutput: 'a b c' },
      { input: '79', expectedOutput: null },
      { input: '222', expectedOutput: null },
    ],
    exampleCount: 2,
    explanation: 'Recurse over the digits: for the current digit, try each of its letters in order, append it and recurse to the next digit; at the end, record the combination. Because each digit\'s letters are tried in alphabetical order, the results come out in lexicographic order. The output size is up to 4^n, so the time is O(n × 4^n).',
    solve: (input) => {
      const k = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' }; const d = input.trim(); const out = [];
      const go = (i, s) => { if (i === d.length) { out.push(s); return; } for (const c of k[d[i]]) go(i + 1, s + c); };
      go(0, ''); return out.join(' ');
    },
    brute: (input) => {
      const k = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' };
      let acc = ['']; for (const d of input.trim()) acc = acc.flatMap((s) => [...k[d]].map((c) => s + c));
      return acc.sort().join(' ');
    },
    randomInput: () => Array.from({ length: rand(1, 4) }, () => rand(2, 9)).join(''),
  }),
  problem({
    title: 'Rat in a maze',
    topic: 'Backtracking', companyTier: 'B', companyTags: MID,
    statement: 'A rat starts at the top-left cell of an n × n maze and must reach the bottom-right cell. Cells with 1 are open and cells with 0 are blocked. It moves Down, Left, Right or Up and cannot visit a cell twice in one path. Print every possible path as a string of D, L, R and U moves, in lexicographic order, separated by spaces. Print -1 if there is no path.',
    inputFormat: 'First line: n. Next n lines: n values (0 or 1) each.',
    outputFormat: 'The paths separated by spaces, or -1.',
    constraints: '2 ≤ n ≤ 5',
    tests: [
      { input: '4\n1 0 0 0\n1 1 0 1\n1 1 0 0\n0 1 1 1', expectedOutput: 'DDRDRR DRDDRR' },
      { input: '2\n1 0\n1 0', expectedOutput: '-1' },
      { input: '2\n1 1\n1 1', expectedOutput: 'DR RD' },
      { input: '2\n0 1\n1 1', expectedOutput: '-1' },
    ],
    exampleCount: 1,
    explanation: 'Depth-first backtracking: from the current cell, try the moves in the order D, L, R, U (alphabetical, so paths come out sorted). Step into a cell only if it is inside the maze, open and not already on the current path; mark it, recurse, then unmark it when you return so other paths can use it. A blocked start or end cell means no paths.',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const g = l.slice(1, n + 1).map(nums); const out = [];
      if (!g[0][0] || !g[n - 1][n - 1]) return '-1';
      const seen = g.map((row) => row.map(() => false)); const moves = [['D', 1, 0], ['L', 0, -1], ['R', 0, 1], ['U', -1, 0]];
      const go = (x, y, path) => {
        if (x === n - 1 && y === n - 1) { out.push(path); return; }
        for (const [c, dx, dy] of moves) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < n && b < n && g[a][b] && !seen[a][b]) { seen[a][b] = true; go(a, b, path + c); seen[a][b] = false; } }
      };
      seen[0][0] = true; go(0, 0, '');
      return out.length ? out.join(' ') : '-1';
    },
    // Explicit-stack search over (cell, path, visited set), then sort.
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const g = l.slice(1, n + 1).map(nums);
      if (!g[0][0] || !g[n - 1][n - 1]) return '-1';
      const out = []; const stack = [[0, 0, '', new Set(['0,0'])]];
      while (stack.length) {
        const [x, y, p, vis] = stack.pop();
        if (x === n - 1 && y === n - 1) { out.push(p); continue; }
        for (const [c, dx, dy] of [['U', -1, 0], ['R', 0, 1], ['L', 0, -1], ['D', 1, 0]]) {
          const a = x + dx, b = y + dy, key = `${a},${b}`;
          if (a >= 0 && b >= 0 && a < n && b < n && g[a][b] && !vis.has(key)) stack.push([a, b, p + c, new Set([...vis, key])]);
        }
      }
      return out.length ? out.sort().join(' ') : '-1';
    },
    randomInput: () => { const n = rand(2, 4); return `${n}\n${Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < 0.7 ? 1 : 0)).join(' ')).join('\n')}`; },
  }),
];

// Some tests above leave expectedOutput as null when the output is too long
// to write by hand (e.g. 63 Hanoi moves). Fill those from the reference
// solution; verify.js still checks them against the brute-force solution.
const all = [...sorting, ...binarySearch, ...linkedLists, ...recursion];
for (const p of all) {
  for (const t of p.tests) if (t.expectedOutput === null) t.expectedOutput = p.solve(t.input);
  p.testCases = p.tests;
}

module.exports = all;
