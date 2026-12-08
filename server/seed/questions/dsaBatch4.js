// DSA core batch 4: heaps, greedy, intervals and basic dynamic programming.
// 27 problems, Tier A to D. Tier D problems are the level of top product
// company online assessments and interviews.

const { problem, lines, nums, rand, randArray, randWord, SERVICE, MID, PRODUCT } = require('./dsaHelpers');

const MIDP = [...MID, ...PRODUCT];
const MOD = 1000000007;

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

const readPairs = (l, from, count) => Array.from({ length: count }, (_, i) => nums(l[from + i]));
const pairsText = (ps) => ps.map(([a, b]) => `${a} ${b}`).join('\n');
// Sorted, non-overlapping, non-touching intervals with coordinates in [0, hi].
function randDisjoint(count, hi) {
  const pts = [...new Set(randArray(count * 4, 0, hi))].sort((x, y) => x - y);
  const out = []; for (let i = 0; i + 1 < pts.length && out.length < count; i += 2) out.push([pts[i], pts[i + 1]]);
  return out;
}

// ============================ Heaps (7) ============================
const heaps = [
  problem({
    title: 'K largest elements',
    topic: 'Heap', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the k largest elements of the array in descending order.',
    inputFormat: 'First line: n and k. Second line: n integers.',
    outputFormat: 'k space-separated integers, largest first.',
    constraints: '1 ≤ k ≤ n ≤ 10^5',
    tests: [
      { input: '7 3\n1 23 12 9 30 2 50', expectedOutput: '50 30 23' },
      { input: '1 1\n-4', expectedOutput: '-4' },
      { input: '3 3\n5 5 1', expectedOutput: '5 5 1' },
      { input: '5 2\n4 4 4 4 4', expectedOutput: '4 4' },
    ],
    exampleCount: 1,
    explanation: 'Keep a min-heap of size k. Push each element; if the heap grows past k, remove its smallest. At the end the heap holds the k largest, and the smallest of them sits on top. O(n log k), better than sorting everything (O(n log n)) when k is small.',
    solve: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const h = new Heap((a, b) => a < b);
      for (const x of nums(l[1])) { h.push(x); if (h.size > k) h.pop(); }
      const out = []; while (h.size) out.push(h.pop()); return out.reverse().join(' ');
    },
    brute: (input) => { const l = lines(input); const [, k] = nums(l[0]); return nums(l[1]).sort((a, b) => b - a).slice(0, k).join(' '); },
    randomInput: () => { const n = rand(1, 10); return `${n} ${rand(1, n)}\n${randArray(n, -9, 9).join(' ')}`; },
  }),
  problem({
    title: 'Kth smallest element',
    topic: 'Heap', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the kth smallest element of the array (counting duplicates: in 1 1 2, the 2nd smallest is 1).',
    inputFormat: 'First line: n and k. Second line: n integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ k ≤ n ≤ 10^5',
    tests: [
      { input: '6 3\n7 10 4 3 20 15', expectedOutput: '7' },
      { input: '1 1\n9', expectedOutput: '9' },
      { input: '5 2\n5 1 1 2 3', expectedOutput: '1' },
      { input: '4 4\n-1 -5 3 0', expectedOutput: '3' },
    ],
    exampleCount: 1,
    explanation: 'Keep a max-heap of the k smallest values seen so far: push each element and, if the heap holds more than k, remove the largest. The top of the heap is then the kth smallest. O(n log k). Quickselect gives O(n) on average and is a common follow-up.',
    solve: (input) => {
      const l = lines(input); const [, k] = nums(l[0]); const h = new Heap((a, b) => a > b);
      for (const x of nums(l[1])) { h.push(x); if (h.size > k) h.pop(); }
      return String(h.peek());
    },
    brute: (input) => { const l = lines(input); const [, k] = nums(l[0]); return String(nums(l[1]).sort((a, b) => a - b)[k - 1]); },
    randomInput: () => { const n = rand(1, 10); return `${n} ${rand(1, n)}\n${randArray(n, -9, 9).join(' ')}`; },
  }),
  problem({
    title: 'Connect ropes at minimum cost',
    topic: 'Heap', companyTier: 'B', companyTags: MID,
    statement: 'You have n ropes. Joining two ropes of lengths a and b costs a + b and gives one rope of length a + b. Print the minimum total cost to join all ropes into one.',
    inputFormat: 'First line: n. Second line: n rope lengths.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ length ≤ 10^4',
    tests: [
      { input: '4\n4 3 2 6', expectedOutput: '29' },
      { input: '1\n10', expectedOutput: '0' },
      { input: '3\n1 2 3', expectedOutput: '9' },
      { input: '5\n1 1 1 1 1', expectedOutput: '12' },
    ],
    exampleCount: 1,
    explanation: 'Always join the two shortest ropes. A rope joined early is paid for again in every later join, so short ropes should be the ones joined first. A min-heap gives the two shortest in O(log n): pop two, add their sum to the cost, push the sum back. O(n log n). This is the same idea as Huffman coding.',
    solve: (input) => {
      const l = lines(input); const h = new Heap((a, b) => a < b); for (const x of nums(l[1])) h.push(x);
      let cost = 0; while (h.size > 1) { const s = h.pop() + h.pop(); cost += s; h.push(s); } return String(cost);
    },
    // Try every possible pair at every step.
    brute: (input) => {
      const best = (arr) => { if (arr.length < 2) return 0; let m = Infinity; for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) { const s = arr[i] + arr[j]; m = Math.min(m, s + best([...arr.filter((_, t) => t !== i && t !== j), s])); } return m; };
      return String(best(nums(lines(input)[1])));
    },
    randomInput: () => { const n = rand(1, 5); return `${n}\n${randArray(n, 1, 9).join(' ')}`; },
  }),
  problem({
    title: 'K closest points to the office',
    topic: 'Heap', companyTier: 'B', companyTags: MIDP,
    statement: 'The office is at (0, 0). Given n delivery points, print the k points closest to the office (straight-line distance), nearest first. Break ties by smaller x, then smaller y.',
    inputFormat: 'First line: n and k. Next n lines: x and y.',
    outputFormat: 'k lines, each "x y".',
    constraints: '1 ≤ k ≤ n ≤ 10^5, −10^4 ≤ x, y ≤ 10^4',
    tests: [
      { input: '3 2\n1 3\n-2 2\n5 8', expectedOutput: '-2 2\n1 3' },
      { input: '1 1\n0 0', expectedOutput: '0 0' },
      { input: '4 2\n1 0\n0 1\n-1 0\n0 -1', expectedOutput: '-1 0\n0 -1' },
      { input: '3 3\n3 4\n-3 -4\n0 5', expectedOutput: '-3 -4\n0 5\n3 4' },
    ],
    exampleCount: 1,
    explanation: 'Compare squared distances x² + y² (no square roots, so no floating-point error). Keep a max-heap of size k ordered by (distance, x, y): push each point and pop the "worst" one when the heap exceeds k. Finally sort the k survivors. O(n log k).',
    solve: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]); const key = ([x, y]) => [x * x + y * y, x, y];
      const worse = (a, b) => { const p = key(a), q = key(b); for (let i = 0; i < 3; i++) if (p[i] !== q[i]) return p[i] > q[i]; return false; };
      const h = new Heap(worse); for (const pt of readPairs(l, 1, n)) { h.push(pt); if (h.size > k) h.pop(); }
      const out = []; while (h.size) out.push(h.pop()); return pairsText(out.reverse());
    },
    brute: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]);
      return pairsText(readPairs(l, 1, n).sort((a, b) => (a[0] ** 2 + a[1] ** 2) - (b[0] ** 2 + b[1] ** 2) || a[0] - b[0] || a[1] - b[1]).slice(0, k));
    },
    randomInput: () => { const n = rand(1, 8); return `${n} ${rand(1, n)}\n${pairsText(Array.from({ length: n }, () => [rand(-3, 3), rand(-3, 3)]))}`; },
  }),
  problem({
    title: 'Merge k sorted lists',
    topic: 'Heap', companyTier: 'C', companyTags: MIDP,
    statement: 'Merge k sorted lists into one sorted list.',
    inputFormat: 'First line: k. Next k lines: the length m of a list, followed by its m numbers in non-decreasing order.',
    outputFormat: 'All numbers in non-decreasing order, space-separated.',
    constraints: '1 ≤ k ≤ 10^4, 1 ≤ m, total numbers ≤ 10^5',
    tests: [
      { input: '3\n3 1 4 5\n3 1 3 4\n2 2 6', expectedOutput: '1 1 2 3 4 4 5 6' },
      { input: '1\n1 7', expectedOutput: '7' },
      { input: '2\n2 -3 -1\n3 -2 0 9', expectedOutput: '-3 -2 -1 0 9' },
      { input: '3\n1 5\n1 5\n1 5', expectedOutput: '5 5 5' },
    ],
    exampleCount: 1,
    explanation: 'Put the first element of every list into a min-heap, remembering which list it came from. Repeatedly pop the smallest, print it, and push the next element from the same list. The heap never holds more than k items, so the total is O(N log k) for N numbers. Merging the lists one by one is O(N × k).',
    solve: (input) => {
      const l = lines(input); const k = Number(l[0]); const lists = l.slice(1, k + 1).map((r) => nums(r).slice(1));
      const h = new Heap((a, b) => a[0] < b[0]); lists.forEach((ls, i) => h.push([ls[0], i, 0]));
      const out = []; while (h.size) { const [v, i, j] = h.pop(); out.push(v); if (j + 1 < lists[i].length) h.push([lists[i][j + 1], i, j + 1]); }
      return out.join(' ');
    },
    brute: (input) => { const l = lines(input); const k = Number(l[0]); return l.slice(1, k + 1).flatMap((r) => nums(r).slice(1)).sort((a, b) => a - b).join(' '); },
    randomInput: () => { const k = rand(1, 4); return `${k}\n${Array.from({ length: k }, () => { const m = rand(1, 4); return `${m} ${randArray(m, -5, 5).sort((a, b) => a - b).join(' ')}`; }).join('\n')}`; },
  }),
  problem({
    title: 'Running median',
    topic: 'Heap', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Numbers arrive one at a time. After each arrival, print the median of all numbers so far. With an even count, the median is the average of the two middle values (it may end in .5).',
    inputFormat: 'First line: n. Second line: n integers in arrival order.',
    outputFormat: 'n medians, space-separated. Print whole numbers without a decimal point and halves as, e.g., 2.5.',
    constraints: '1 ≤ n ≤ 10^5, −10^5 ≤ value ≤ 10^5',
    tests: [
      { input: '4\n5 15 1 3', expectedOutput: '5 10 5 4' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '2\n1 2', expectedOutput: '1 1.5' },
      { input: '3\n-1 -2 -3', expectedOutput: '-1 -1.5 -2' },
    ],
    exampleCount: 1,
    explanation: 'Use two heaps: a max-heap for the smaller half and a min-heap for the larger half, balanced so the max-heap has the same size or one more. Insert into the right half, rebalance by moving one top across, and read the median from the tops. O(log n) per number. Re-sorting after every arrival is O(n² log n).',
    solve: (input) => {
      const lo = new Heap((a, b) => a > b), hi = new Heap((a, b) => a < b); const out = [];
      for (const x of nums(lines(input)[1])) {
        if (!lo.size || x <= lo.peek()) lo.push(x); else hi.push(x);
        if (lo.size > hi.size + 1) hi.push(lo.pop()); else if (hi.size > lo.size) lo.push(hi.pop());
        out.push(lo.size > hi.size ? lo.peek() : (lo.peek() + hi.peek()) / 2);
      }
      return out.join(' ');
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const out = [];
      for (let i = 1; i <= a.length; i++) { const s = a.slice(0, i).sort((x, y) => x - y); out.push(i % 2 ? s[(i - 1) / 2] : (s[i / 2 - 1] + s[i / 2]) / 2); }
      return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, -6, 6).join(' ')}`; },
  }),
  problem({
    title: 'Task scheduler with cooldown',
    topic: 'Heap', companyTier: 'D', companyTags: PRODUCT,
    statement: 'A CPU runs tasks labelled with capital letters, one per time unit, in any order. Two runs of the same letter must be at least n units apart (other tasks or idle units in between). Print the minimum number of time units needed to run all tasks.',
    inputFormat: 'First line: n (the cooldown). Second line: the tasks as a string of capital letters.',
    outputFormat: 'One integer.',
    constraints: '0 ≤ n ≤ 100, 1 ≤ tasks ≤ 10^4',
    tests: [
      { input: '2\nAAABBB', expectedOutput: '8' },
      { input: '0\nAAABBB', expectedOutput: '6' },
      { input: '2\nAAAAAABCDEFG', expectedOutput: '16' },
      { input: '1\nA', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'Simulate with a max-heap of remaining counts: each time unit, run the task with the most copies left, then park it in a cooldown queue until it may run again; if nothing is ready, the CPU idles. Running the most frequent task first is what keeps idle time low. There is also a formula: with the top count f shared by c letters, the answer is max(total tasks, (f − 1) × (n + 1) + c).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const cnt = {}; for (const c of l[1]) cnt[c] = (cnt[c] || 0) + 1;
      const h = new Heap((a, b) => a > b); Object.values(cnt).forEach((c) => h.push(c));
      const wait = []; let w = 0, t = 0;
      while (h.size || w < wait.length) {
        t++;
        if (h.size) { const c = h.pop() - 1; if (c > 0) wait.push([c, t + n]); }
        if (w < wait.length && wait[w][1] === t) h.push(wait[w++][0]);
      }
      return String(t);
    },
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const cnt = {}; for (const c of l[1]) cnt[c] = (cnt[c] || 0) + 1;
      const f = Math.max(...Object.values(cnt)); const c = Object.values(cnt).filter((x) => x === f).length;
      return String(Math.max(l[1].length, (f - 1) * (n + 1) + c));
    },
    randomInput: () => `${rand(0, 3)}\n${randWord(rand(1, 10), 'AABBCD')}`,
  }),
];

// ============================ Greedy (7) ============================
const NOTES = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const greedy = [
  problem({
    title: 'Fewest notes and coins',
    topic: 'Greedy', companyTier: 'A', companyTags: SERVICE,
    statement: 'Indian currency comes in 1, 2, 5, 10, 20, 50, 100, 200, 500 and 2000. Print the minimum number of notes and coins needed to pay exactly N rupees.',
    inputFormat: 'One integer N.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ N ≤ 10^9',
    tests: [
      { input: '2888', expectedOutput: '10' },
      { input: '1', expectedOutput: '1' },
      { input: '4000', expectedOutput: '2' },
      { input: '93', expectedOutput: '5' },
      { input: '1000000000', expectedOutput: '500000' },
    ],
    exampleCount: 2,
    explanation: 'Take as many of the largest denomination as fit, then move to the next one down. This greedy choice is optimal for Indian currency (as for most real currencies), so it runs in O(number of denominations). It is not optimal for every coin system: with coins 1, 3 and 4, paying 6 greedily uses 4 + 1 + 1, but 3 + 3 is better. That case needs dynamic programming.',
    solve: (input) => { let n = Number(lines(input)[0]), c = 0; for (const d of NOTES) { c += Math.floor(n / d); n %= d; } return String(c); },
    brute: (input) => {
      const n = Number(lines(input)[0]); const dp = new Array(n + 1).fill(Infinity); dp[0] = 0;
      for (let v = 1; v <= n; v++) for (const d of NOTES) if (d <= v) dp[v] = Math.min(dp[v], dp[v - d] + 1);
      return String(dp[n]);
    },
    bruteOnTests: false, // the table would have N entries
    randomInput: () => String(rand(1, 3000)),
  }),
  problem({
    title: 'Lemonade change',
    topic: 'Greedy', companyTier: 'A', companyTags: SERVICE,
    statement: 'A lemonade costs ₹5. Customers queue up and each pays with one ₹5, ₹10 or ₹20 note. You start with no change. Print YES if you can give every customer correct change in order, otherwise NO.',
    inputFormat: 'First line: n. Second line: the n notes in queue order.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '5\n5 5 5 10 20', expectedOutput: 'YES' },
      { input: '5\n5 5 10 10 20', expectedOutput: 'NO' },
      { input: '1\n10', expectedOutput: 'NO' },
      { input: '4\n5 10 5 20', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Count your ₹5 and ₹10 notes. A ₹10 needs one ₹5 back. For a ₹20, give ₹10 + ₹5 if you can, and only otherwise three ₹5s: ₹5 notes are more useful later, because they can make change for both ₹10 and ₹20. O(n).',
    solve: (input) => {
      let f = 0, t = 0;
      for (const b of nums(lines(input)[1])) {
        if (b === 5) f++;
        else if (b === 10) { if (!f) return 'NO'; f--; t++; }
        else if (t && f) { t--; f--; } else if (f >= 3) f -= 3; else return 'NO';
      }
      return 'YES';
    },
    // Try both ways of changing every ₹20.
    brute: (input) => {
      const a = nums(lines(input)[1]);
      const go = (i, f, t) => {
        if (i === a.length) return true;
        if (a[i] === 5) return go(i + 1, f + 1, t);
        if (a[i] === 10) return f > 0 && go(i + 1, f - 1, t + 1);
        return (t > 0 && f > 0 && go(i + 1, f - 1, t - 1)) || (f >= 3 && go(i + 1, f - 3, t));
      };
      return go(0, 0, 0) ? 'YES' : 'NO';
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${Array.from({ length: n }, () => [5, 5, 5, 10, 20][rand(0, 4)]).join(' ')}`; },
  }),
  problem({
    title: 'Fewest jumps to the end',
    topic: 'Greedy', companyTier: 'C', companyTags: MIDP,
    statement: 'You start at index 0. From index i you can jump forward by any distance from 1 up to a[i]. Print the minimum number of jumps to reach the last index, or -1 if it cannot be reached.',
    inputFormat: 'First line: n. Second line: n non-negative integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ a[i] ≤ 10^5',
    tests: [
      { input: '5\n2 3 1 1 4', expectedOutput: '2' },
      { input: '1\n0', expectedOutput: '0' },
      { input: '5\n3 2 1 0 4', expectedOutput: '-1' },
      { input: '3\n1 1 1', expectedOutput: '2' },
    ],
    exampleCount: 2,
    explanation: 'Think in layers, like BFS: the indices reachable with j jumps form a range. Scan that range, tracking the farthest index any of them can reach; that farthest point ends the range for j + 1 jumps. If a range adds nothing new before the end, the end is unreachable. O(n), against O(n²) for checking every jump.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const n = a.length; let jumps = 0, end = 0, far = 0;
      for (let i = 0; i < n - 1; i++) {
        far = Math.max(far, i + a[i]);
        if (i === end) { if (far <= i) return '-1'; jumps++; end = far; }
      }
      return String(jumps);
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const n = a.length; const dp = new Array(n).fill(Infinity); dp[0] = 0;
      for (let i = 0; i < n; i++) for (let j = 1; j <= a[i] && i + j < n; j++) dp[i + j] = Math.min(dp[i + j], dp[i] + 1);
      return String(dp[n - 1] === Infinity ? -1 : dp[n - 1]);
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, 0, 3).join(' ')}`; },
  }),
  problem({
    title: 'Petrol pump circuit',
    topic: 'Greedy', companyTier: 'C', companyTags: MIDP,
    statement: 'n petrol pumps stand in a circle. Pump i gives gas[i] litres, and driving from pump i to pump i + 1 (the last to the first) uses cost[i] litres. Starting with an empty tank, print the smallest index from which you can drive once around the whole circle, or -1 if no start works.',
    inputFormat: 'First line: n. Second line: gas. Third line: cost.',
    outputFormat: 'One integer (0-based index), or -1.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ gas, cost ≤ 10^4',
    tests: [
      { input: '5\n1 2 3 4 5\n3 4 5 1 2', expectedOutput: '3' },
      { input: '3\n2 3 4\n3 4 3', expectedOutput: '-1' },
      { input: '1\n5\n5', expectedOutput: '0' },
      { input: '4\n4 1 1 1\n1 1 1 4', expectedOutput: '0' },
    ],
    exampleCount: 2,
    explanation: 'If total gas < total cost, no start works. Otherwise drive from index 0 keeping a running tank; whenever it goes negative at pump i, no pump from the current start up to i can be the answer, so restart from i + 1 with an empty tank. The last restart point is the answer, and it is also the smallest valid start. O(n), against O(n²) for trying every start.',
    solve: (input) => {
      const l = lines(input); const g = nums(l[1]), c = nums(l[2]); let total = 0, tank = 0, start = 0;
      for (let i = 0; i < g.length; i++) { total += g[i] - c[i]; tank += g[i] - c[i]; if (tank < 0) { start = i + 1; tank = 0; } }
      return String(total < 0 ? -1 : start);
    },
    brute: (input) => {
      const l = lines(input); const g = nums(l[1]), c = nums(l[2]); const n = g.length;
      for (let s = 0; s < n; s++) { let tank = 0, ok = true; for (let k = 0; k < n; k++) { const i = (s + k) % n; tank += g[i] - c[i]; if (tank < 0) { ok = false; break; } } if (ok) return String(s); }
      return '-1';
    },
    randomInput: () => { const n = rand(1, 7); return `${n}\n${randArray(n, 0, 5).join(' ')}\n${randArray(n, 0, 5).join(' ')}`; },
  }),
  problem({
    title: 'Job sequencing with deadlines',
    topic: 'Greedy', companyTier: 'B', companyTags: MID,
    statement: 'Each job takes one unit of time and earns its profit only if finished by its deadline. Only one job can run at a time, starting from time 0. Print the maximum total profit.',
    inputFormat: 'First line: n. Next n lines: deadline and profit.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ deadline ≤ n, 1 ≤ profit ≤ 10^4',
    tests: [
      { input: '4\n4 20\n1 10\n1 40\n1 30', expectedOutput: '60' },
      { input: '5\n2 100\n1 19\n2 27\n1 25\n1 15', expectedOutput: '127' },
      { input: '1\n1 5', expectedOutput: '5' },
      { input: '3\n1 1\n1 2\n1 3', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Take jobs in decreasing order of profit, and put each one in the latest free time slot on or before its deadline (keeping earlier slots open for jobs with tighter deadlines). Skip a job if no such slot is free. O(n²) with a simple slot array; a disjoint-set "next free slot" structure makes it nearly O(n log n).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const jobs = readPairs(l, 1, n).sort((a, b) => b[1] - a[1]);
      const slot = new Array(n + 1).fill(false); let profit = 0;
      for (const [d, p] of jobs) for (let t = Math.min(d, n); t >= 1; t--) if (!slot[t]) { slot[t] = true; profit += p; break; }
      return String(profit);
    },
    // Every subset; a set is doable if its sorted deadlines satisfy d[i] ≥ i + 1.
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const jobs = readPairs(l, 1, n); let best = 0;
      for (let m = 0; m < 1 << n; m++) {
        const pick = jobs.filter((_, i) => (m >> i) & 1); const ds = pick.map((j) => j[0]).sort((a, b) => a - b);
        if (ds.every((d, i) => d >= i + 1)) best = Math.max(best, pick.reduce((s, j) => s + j[1], 0));
      }
      return String(best);
    },
    randomInput: () => { const n = rand(1, 7); return `${n}\n${pairsText(Array.from({ length: n }, () => [rand(1, n), rand(1, 20)]))}`; },
  }),
  problem({
    title: 'Sweets for students by rank',
    topic: 'Greedy', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Students stand in a line, each with a score. Every student gets at least one sweet, and a student with a higher score than a neighbour must get more sweets than that neighbour. Print the minimum total number of sweets.',
    inputFormat: 'First line: n. Second line: n scores.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ score ≤ 10^4',
    tests: [
      { input: '3\n1 0 2', expectedOutput: '5' },
      { input: '3\n1 2 2', expectedOutput: '4' },
      { input: '1\n5', expectedOutput: '1' },
      { input: '5\n1 2 3 4 5', expectedOutput: '15' },
      { input: '6\n1 3 4 5 2 1', expectedOutput: '13' },
    ],
    exampleCount: 2,
    explanation: 'Do two passes. Left to right: if a student beats the left neighbour, give one more than that neighbour, otherwise 1. Right to left: if a student beats the right neighbour, raise the count to at least one more than that neighbour. Each pass enforces one side, and taking the larger value keeps both. O(n). Equal scores carry no rule, which is why "1 2 2" needs only 4.',
    solve: (input) => {
      const r = nums(lines(input)[1]); const n = r.length; const c = new Array(n).fill(1);
      for (let i = 1; i < n; i++) if (r[i] > r[i - 1]) c[i] = c[i - 1] + 1;
      for (let i = n - 2; i >= 0; i--) if (r[i] > r[i + 1]) c[i] = Math.max(c[i], c[i + 1] + 1);
      return String(c.reduce((a, b) => a + b, 0));
    },
    // Start everyone at 1 and keep fixing broken rules until none remain.
    brute: (input) => {
      const r = nums(lines(input)[1]); const n = r.length; const c = new Array(n).fill(1); let changed = true;
      while (changed) { changed = false; for (let i = 0; i < n; i++) { if (i > 0 && r[i] > r[i - 1] && c[i] <= c[i - 1]) { c[i] = c[i - 1] + 1; changed = true; } if (i < n - 1 && r[i] > r[i + 1] && c[i] <= c[i + 1]) { c[i] = c[i + 1] + 1; changed = true; } } }
      return String(c.reduce((a, b) => a + b, 0));
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, 0, 4).join(' ')}`; },
  }),
  problem({
    title: 'Largest number from pieces',
    topic: 'Greedy', companyTier: 'B', companyTags: MIDP,
    statement: 'Arrange the given non-negative integers side by side to form the largest possible number. Print it (without leading zeros).',
    inputFormat: 'First line: n. Second line: n non-negative integers.',
    outputFormat: 'The largest number, as a string.',
    constraints: '1 ≤ n ≤ 100, 0 ≤ value ≤ 10^9',
    tests: [
      { input: '5\n3 30 34 5 9', expectedOutput: '9534330' },
      { input: '2\n10 2', expectedOutput: '210' },
      { input: '3\n0 0 0', expectedOutput: '0' },
      { input: '2\n12 121', expectedOutput: '12121' },
    ],
    exampleCount: 2,
    explanation: 'Sorting by numeric value or plain string order both fail (3 vs 30, 12 vs 121). Instead, put a before b when the string a + b is larger than b + a. This comparison is consistent, so sorting with it gives the best arrangement in O(n log n). If the result starts with 0, every piece was 0, so print a single 0.',
    solve: (input) => {
      const s = lines(input)[1].split(/\s+/).sort((a, b) => ((b + a) > (a + b) ? 1 : (b + a) < (a + b) ? -1 : 0)).join('');
      return s[0] === '0' ? '0' : s;
    },
    // Every arrangement; all have the same length, so string comparison picks the largest.
    brute: (input) => {
      const p = lines(input)[1].split(/\s+/); let best = '';
      const go = (cur, rest) => { if (!rest.length) { if (cur > best) best = cur; return; } rest.forEach((x, i) => go(cur + x, rest.filter((_, j) => j !== i))); };
      go('', p); return /^0+$/.test(best) ? '0' : best;
    },
    randomInput: () => { const n = rand(1, 5); return `${n}\n${Array.from({ length: n }, () => [0, 1, 3, 9, 10, 12, 30, 34, 121, 3][rand(0, 9)]).join(' ')}`; },
  }),
];

// ============================ Intervals (5) ============================
const mergeAll = (iv) => {
  const s = [...iv].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = [];
  for (const [a, b] of s) { if (out.length && a <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b); else out.push([a, b]); }
  return out;
};
const intervals = [
  problem({
    title: 'Insert a new interval',
    topic: 'Intervals', companyTier: 'B', companyTags: MIDP,
    statement: 'You are given sorted, non-overlapping intervals and one new interval. Insert it, merging anything it overlaps or touches, and print the resulting intervals in order.',
    inputFormat: 'First line: n. Next n lines: start and end, sorted. Last line: the new interval.',
    outputFormat: 'One interval per line, "start end".',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start ≤ end ≤ 10^9',
    tests: [
      { input: '2\n1 3\n6 9\n2 5', expectedOutput: '1 5\n6 9' },
      { input: '5\n1 2\n3 5\n6 7\n8 10\n12 16\n4 8', expectedOutput: '1 2\n3 10\n12 16' },
      { input: '1\n3 4\n1 2', expectedOutput: '1 2\n3 4' },
      { input: '1\n1 5\n5 7', expectedOutput: '1 7' },
    ],
    exampleCount: 2,
    explanation: 'The list is already sorted, so one pass is enough: copy every interval that ends before the new one starts, then absorb every interval that overlaps it (taking the minimum start and maximum end), then copy the rest. O(n). Appending and re-sorting works too but costs O(n log n).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const iv = readPairs(l, 1, n); let [s, e] = nums(l[n + 1]); const out = []; let i = 0;
      while (i < n && iv[i][1] < s) out.push(iv[i++]);
      while (i < n && iv[i][0] <= e) { s = Math.min(s, iv[i][0]); e = Math.max(e, iv[i][1]); i++; }
      out.push([s, e]); while (i < n) out.push(iv[i++]);
      return pairsText(out);
    },
    brute: (input) => { const l = lines(input); const n = Number(l[0]); return pairsText(mergeAll([...readPairs(l, 1, n), nums(l[n + 1])])); },
    randomInput: () => { const iv = randDisjoint(rand(1, 4), 20); const a = rand(0, 20), b = rand(0, 20); return `${iv.length}\n${pairsText(iv)}\n${Math.min(a, b)} ${Math.max(a, b)}`; },
  }),
  problem({
    title: 'Fewest meetings to cancel',
    topic: 'Intervals', companyTier: 'C', companyTags: MIDP,
    statement: 'There is one meeting room. Print the minimum number of meetings to cancel so that the remaining meetings do not overlap. A meeting may start exactly when another ends.',
    inputFormat: 'First line: n. Next n lines: start and end (start < end).',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5',
    tests: [
      { input: '4\n1 2\n2 3\n3 4\n1 3', expectedOutput: '1' },
      { input: '3\n1 2\n1 2\n1 2', expectedOutput: '2' },
      { input: '2\n1 2\n2 3', expectedOutput: '0' },
      { input: '1\n5 9', expectedOutput: '0' },
    ],
    exampleCount: 2,
    explanation: 'Keeping the most meetings means cancelling the fewest. Sort by end time and keep a meeting whenever it starts at or after the end of the last kept one: finishing early leaves the most room for the rest. Answer = n − kept. O(n log n). Sorting by start time instead is a common mistake (one long early meeting would block everything).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const iv = readPairs(l, 1, n).sort((a, b) => a[1] - b[1]); let kept = 0, end = -Infinity;
      for (const [s, e] of iv) if (s >= end) { kept++; end = e; }
      return String(n - kept);
    },
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const iv = readPairs(l, 1, n); let best = 0;
      for (let m = 0; m < 1 << n; m++) { const p = iv.filter((_, i) => (m >> i) & 1).sort((a, b) => a[0] - b[0]); if (p.every((x, i) => i === 0 || x[0] >= p[i - 1][1])) best = Math.max(best, p.length); }
      return String(n - best);
    },
    randomInput: () => { const n = rand(1, 8); return `${n}\n${pairsText(Array.from({ length: n }, () => { const s = rand(0, 8); return [s, s + rand(1, 4)]; }))}`; },
  }),
  problem({
    title: 'Common free slots of two calendars',
    topic: 'Intervals', companyTier: 'C', companyTags: MIDP,
    statement: 'Two people each have a sorted list of disjoint closed intervals when they are free. Print every interval when both are free, in order. A single shared moment counts as an interval like "5 5". Print -1 if there is none.',
    inputFormat: 'First line: n. Next n lines: the first person\'s intervals. Then m, then m lines for the second person.',
    outputFormat: 'One interval per line, "start end", or -1.',
    constraints: '1 ≤ n, m ≤ 10^5',
    tests: [
      { input: '4\n0 2\n5 10\n13 23\n24 25\n4\n1 5\n8 12\n15 24\n25 26', expectedOutput: '1 2\n5 5\n8 10\n15 23\n24 24\n25 25' },
      { input: '1\n1 3\n1\n5 9', expectedOutput: '-1' },
      { input: '1\n1 5\n1\n2 3', expectedOutput: '2 3' },
      { input: '2\n1 2\n4 6\n1\n0 9', expectedOutput: '1 2\n4 6' },
    ],
    exampleCount: 1,
    explanation: 'Use two pointers, one per list. The overlap of the current pair is [max of starts, min of ends], which is real when that start ≤ end. Then advance the pointer whose interval ends first, since it cannot overlap anything further. O(n + m), instead of comparing every pair.',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const A = readPairs(l, 1, n); const m = Number(l[n + 1]); const B = readPairs(l, n + 2, m);
      const out = []; let i = 0, j = 0;
      while (i < n && j < m) { const s = Math.max(A[i][0], B[j][0]), e = Math.min(A[i][1], B[j][1]); if (s <= e) out.push([s, e]); if (A[i][1] < B[j][1]) i++; else j++; }
      return out.length ? pairsText(out) : '-1';
    },
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const A = readPairs(l, 1, n); const m = Number(l[n + 1]); const B = readPairs(l, n + 2, m); const out = [];
      for (const a of A) for (const b of B) { const s = Math.max(a[0], b[0]), e = Math.min(a[1], b[1]); if (s <= e) out.push([s, e]); }
      out.sort((x, y) => x[0] - y[0]); return out.length ? pairsText(out) : '-1';
    },
    randomInput: () => { const A = randDisjoint(rand(1, 3), 15), B = randDisjoint(rand(1, 3), 15); return `${A.length}\n${pairsText(A)}\n${B.length}\n${pairsText(B)}`; },
  }),
  problem({
    title: 'Total length of road repaired',
    topic: 'Intervals', companyTier: 'A', companyTags: SERVICE,
    statement: 'Repair crews worked on stretches of a road. A stretch "s e" covers the road from kilometre s to kilometre e. Stretches may overlap. Print the total length of road that was repaired at least once.',
    inputFormat: 'First line: n. Next n lines: s and e (s < e).',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ s < e ≤ 10^9',
    tests: [
      { input: '3\n1 4\n2 6\n8 10', expectedOutput: '7' },
      { input: '1\n0 1', expectedOutput: '1' },
      { input: '2\n1 5\n2 3', expectedOutput: '4' },
      { input: '2\n1 2\n2 3', expectedOutput: '2' },
    ],
    exampleCount: 1,
    explanation: 'Merge the stretches: sort by start, extend the current block while the next stretch starts before or at its end, and add each finished block\'s length to the total. O(n log n). Adding up the lengths directly double-counts overlaps (the first example would give 9 instead of 7).',
    solve: (input) => { const l = lines(input); const n = Number(l[0]); return String(mergeAll(readPairs(l, 1, n)).reduce((s, [a, b]) => s + b - a, 0)); },
    // Count each 1 km piece [x, x + 1) that some stretch covers.
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const iv = readPairs(l, 1, n); let c = 0;
      for (let x = 0; x < 40; x++) if (iv.some(([s, e]) => s <= x && x < e)) c++;
      return String(c);
    },
    randomInput: () => { const n = rand(1, 6); return `${n}\n${pairsText(Array.from({ length: n }, () => { const s = rand(0, 20); return [s, s + rand(1, 8)]; }))}`; },
  }),
  problem({
    title: 'Free time common to the whole team',
    topic: 'Intervals', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Each team member has a sorted list of busy intervals. Print every gap of positive length when nobody is busy, between the earliest start and the latest end, in order. Print -1 if there is no such gap. "1 3" and "3 5" touch, so there is no gap between them.',
    inputFormat: 'First line: k (team members). Next k lines: m, followed by m pairs "start end" for that member.',
    outputFormat: 'One gap per line, "start end", or -1.',
    constraints: '1 ≤ k ≤ 50, 1 ≤ m ≤ 50, 0 ≤ start < end ≤ 10^8',
    tests: [
      { input: '3\n2 1 3 6 7\n1 2 4\n2 2 5 9 12', expectedOutput: '5 6\n7 9' },
      { input: '2\n1 1 3\n1 3 5', expectedOutput: '-1' },
      { input: '1\n2 1 2 5 6', expectedOutput: '2 5' },
      { input: '2\n1 1 10\n2 2 3 4 5', expectedOutput: '-1' },
    ],
    exampleCount: 1,
    explanation: 'Who is busy does not matter, only whether anyone is. Put every busy interval from every person into one list, sort by start and merge. The gaps between consecutive merged blocks are the common free time. O(N log N) for N intervals in total (a heap merging the k sorted lists gives O(N log k)).',
    solve: (input) => {
      const l = lines(input); const k = Number(l[0]); const all = [];
      for (let i = 1; i <= k; i++) { const v = nums(l[i]); for (let j = 0; j < v[0]; j++) all.push([v[1 + 2 * j], v[2 + 2 * j]]); }
      const m = mergeAll(all); const out = []; for (let i = 1; i < m.length; i++) out.push([m[i - 1][1], m[i][0]]);
      return out.length ? pairsText(out) : '-1';
    },
    // Mark each unit of time [x, x + 1) as busy or free and collect the free runs.
    brute: (input) => {
      const l = lines(input); const k = Number(l[0]); const all = [];
      for (let i = 1; i <= k; i++) { const v = nums(l[i]); for (let j = 0; j < v[0]; j++) all.push([v[1 + 2 * j], v[2 + 2 * j]]); }
      const lo = Math.min(...all.map((x) => x[0])), hi = Math.max(...all.map((x) => x[1])); const out = []; let start = null;
      for (let x = lo; x <= hi; x++) {
        const free = x < hi && !all.some(([s, e]) => s <= x && x < e);
        if (free && start === null) start = x; if (!free && start !== null) { out.push([start, x]); start = null; }
      }
      return out.length ? pairsText(out) : '-1';
    },
    randomInput: () => { const k = rand(1, 3); return `${k}\n${Array.from({ length: k }, () => { const iv = randDisjoint(rand(1, 3), 20); return `${iv.length} ${iv.map(([a, b]) => `${a} ${b}`).join(' ')}`; }).join('\n')}`; },
  }),
];

// ============================ Dynamic programming (8) ============================
const readGrid = (input) => { const l = lines(input); const [R, C] = nums(l[0]); return { R, C, g: l.slice(1, R + 1).map(nums) }; };
const randGridInput = (lo, hi) => { const R = rand(1, 4), C = rand(1, 4); return `${R} ${C}\n${Array.from({ length: R }, () => randArray(C, lo, hi).join(' ')).join('\n')}`; };
const dp = [
  problem({
    title: 'Houses on a street',
    topic: 'Dynamic Programming', companyTier: 'B', companyTags: MIDP,
    statement: 'A fundraiser visits houses along a street; house i will donate a[i]. Neighbouring houses talk to each other, so the fundraiser can never collect from two adjacent houses. Print the maximum total that can be collected.',
    inputFormat: 'First line: n. Second line: n non-negative integers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ a[i] ≤ 10^4',
    tests: [
      { input: '4\n1 2 3 1', expectedOutput: '4' },
      { input: '5\n2 7 9 3 1', expectedOutput: '12' },
      { input: '1\n5', expectedOutput: '5' },
      { input: '4\n2 1 1 2', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'This is the classic "house robber" problem. For each house, the best total up to here is the larger of (skip this house: best up to the previous one) and (take it: a[i] + best up to two houses back). Only the last two values are needed, so it runs in O(n) time and O(1) memory. Taking every other house is wrong: in "2 1 1 2" the best is the first and last.',
    solve: (input) => { let take = 0, skip = 0; for (const x of nums(lines(input)[1])) [take, skip] = [skip + x, Math.max(take, skip)]; return String(Math.max(take, skip)); },
    brute: (input) => {
      const a = nums(lines(input)[1]); let best = 0;
      for (let m = 0; m < 1 << a.length; m++) if (!(m & (m >> 1))) best = Math.max(best, a.reduce((s, x, i) => s + ((m >> i) & 1 ? x : 0), 0));
      return String(best);
    },
    randomInput: () => { const n = rand(1, 10); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Paths through a grid with blocked cells',
    topic: 'Dynamic Programming', companyTier: 'B', companyTags: MIDP,
    statement: 'A robot starts at the top-left cell and must reach the bottom-right cell, moving only right or down. Cells marked 1 are blocked. Print the number of different paths, modulo 1 000 000 007.',
    inputFormat: 'First line: rows and columns. Next lines: the grid (0 = open, 1 = blocked).',
    outputFormat: 'One integer.',
    constraints: '1 ≤ rows, columns ≤ 1000',
    tests: [
      { input: '3 3\n0 0 0\n0 1 0\n0 0 0', expectedOutput: '2' },
      { input: '1 1\n0', expectedOutput: '1' },
      { input: '2 2\n0 1\n1 0', expectedOutput: '0' },
      { input: '1 1\n1', expectedOutput: '0' },
      { input: '3 4\n0 0 0 0\n0 0 0 0\n0 0 0 0', expectedOutput: '10' },
    ],
    exampleCount: 1,
    explanation: 'The number of ways to reach a cell is the ways to reach the cell above plus the ways to reach the cell to its left; a blocked cell has 0 ways. Fill the table row by row, starting from 1 at the top-left (or 0 if it is blocked). O(rows × columns). Recursion without saving results repeats the same sub-paths exponentially many times.',
    solve: (input) => {
      const { R, C, g } = readGrid(input); const w = new Array(C).fill(0); w[0] = g[0][0] ? 0 : 1;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { if (g[i][j]) w[j] = 0; else if (j > 0) w[j] = (w[j] + w[j - 1]) % MOD; }
      return String(w[C - 1]);
    },
    brute: (input) => { const { R, C, g } = readGrid(input); const go = (i, j) => (i >= R || j >= C || g[i][j] ? 0 : i === R - 1 && j === C - 1 ? 1 : go(i + 1, j) + go(i, j + 1)); return String(go(0, 0)); },
    randomInput: () => { const R = rand(1, 5), C = rand(1, 5); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => (rand(0, 3) === 0 ? 1 : 0)).join(' ')).join('\n')}`; },
  }),
  problem({
    title: 'Cheapest path through a grid',
    topic: 'Dynamic Programming', companyTier: 'B', companyTags: MID,
    statement: 'Each cell of a grid has a toll. Moving only right or down from the top-left to the bottom-right cell, you pay the toll of every cell you pass through (including both ends). Print the minimum total toll.',
    inputFormat: 'First line: rows and columns. Next lines: the grid of tolls.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ rows, columns ≤ 1000, 0 ≤ toll ≤ 100',
    tests: [
      { input: '3 3\n1 3 1\n1 5 1\n4 2 1', expectedOutput: '7' },
      { input: '1 1\n5', expectedOutput: '5' },
      { input: '2 3\n1 2 3\n4 5 6', expectedOutput: '12' },
      { input: '3 1\n2\n0\n3', expectedOutput: '5' },
    ],
    exampleCount: 1,
    explanation: 'The cheapest way into a cell comes either from above or from the left, so best[i][j] = toll[i][j] + min(best above, best left), with only one choice along the first row and column. One row of the table is enough. O(rows × columns). Greedily stepping to the cheaper neighbour fails: in the example it walks 1 → 1 → 4 and is forced into an expensive route.',
    solve: (input) => {
      const { R, C, g } = readGrid(input); const b = new Array(C).fill(Infinity); b[0] = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) b[j] = g[i][j] + Math.min(b[j], j > 0 ? b[j - 1] : Infinity);
      return String(b[C - 1]);
    },
    brute: (input) => { const { R, C, g } = readGrid(input); const go = (i, j) => (i >= R || j >= C ? Infinity : i === R - 1 && j === C - 1 ? g[i][j] : g[i][j] + Math.min(go(i + 1, j), go(i, j + 1))); return String(go(0, 0)); },
    randomInput: () => randGridInput(0, 9),
  }),
  problem({
    title: 'Longest common subsequence',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'A subsequence keeps characters in order but may skip some ("ace" is a subsequence of "abcde"). Print the length of the longest subsequence common to both strings.',
    inputFormat: 'First line: string a. Second line: string b.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 1000',
    tests: [
      { input: 'abcde\nace', expectedOutput: '3' },
      { input: 'abc\ndef', expectedOutput: '0' },
      { input: 'a\na', expectedOutput: '1' },
      { input: 'AGGTAB\nGXTXAYB', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Let L[i][j] be the answer for the first i characters of a and the first j of b. If a[i] = b[j], L[i][j] = L[i−1][j−1] + 1; otherwise drop one character from one string: L[i][j] = max(L[i−1][j], L[i][j−1]). O(n × m). The same table also answers diff tools, DNA alignment and "minimum deletions to make two strings equal".',
    solve: (input) => {
      const [a, b] = lines(input); let prev = new Array(b.length + 1).fill(0);
      for (let i = 1; i <= a.length; i++) { const cur = [0]; for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]); prev = cur; }
      return String(prev[b.length]);
    },
    // Every subsequence of a, checked against b.
    brute: (input) => {
      const [a, b] = lines(input); let best = 0;
      const isSub = (s) => { let k = 0; for (const c of b) if (k < s.length && c === s[k]) k++; return k === s.length; };
      for (let m = 0; m < 1 << a.length; m++) { const s = [...a].filter((_, i) => (m >> i) & 1).join(''); if (s.length > best && isSub(s)) best = s.length; }
      return String(best);
    },
    randomInput: () => `${randWord(rand(1, 8), 'abc')}\n${randWord(rand(1, 8), 'abc')}`,
  }),
  problem({
    title: 'Split into two equal-sum groups',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'Can the numbers be split into two groups with equal sums (every number in exactly one group)? Print YES or NO.',
    inputFormat: 'First line: n. Second line: n positive integers.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 200, 1 ≤ value ≤ 100',
    tests: [
      { input: '4\n1 5 11 5', expectedOutput: 'YES' },
      { input: '4\n1 2 3 5', expectedOutput: 'NO' },
      { input: '1\n2', expectedOutput: 'NO' },
      { input: '2\n3 3', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'An odd total can never be split. Otherwise the question becomes: can some subset add up to exactly half the total? Keep a boolean array of reachable sums; for each number, go through the sums from high to low and mark s as reachable if s − number was. Going high to low makes sure each number is used at most once. O(n × total), which is fine here since the total is at most 20 000.',
    solve: (input) => {
      const a = nums(lines(input)[1]); const t = a.reduce((x, y) => x + y, 0); if (t % 2) return 'NO';
      const half = t / 2; const can = new Array(half + 1).fill(false); can[0] = true;
      for (const x of a) for (let s = half; s >= x; s--) if (can[s - x]) can[s] = true;
      return can[half] ? 'YES' : 'NO';
    },
    brute: (input) => {
      const a = nums(lines(input)[1]); const t = a.reduce((x, y) => x + y, 0);
      for (let m = 0; m < 1 << a.length; m++) if (2 * a.reduce((s, x, i) => s + ((m >> i) & 1 ? x : 0), 0) === t) return 'YES';
      return 'NO';
    },
    randomInput: () => { const n = rand(1, 8); return `${n}\n${randArray(n, 1, 9).join(' ')}`; },
  }),
  problem({
    title: 'Ways to decode a message',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'Letters are encoded as numbers: A = 1, B = 2, …, Z = 26. Given a string of digits, print the number of ways to decode it, modulo 1 000 000 007. A code may not start with 0, so "06" cannot be read as F.',
    inputFormat: 'One line: the digit string.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 10^5',
    tests: [
      { input: '12', expectedOutput: '2' },
      { input: '226', expectedOutput: '3' },
      { input: '06', expectedOutput: '0' },
      { input: '10', expectedOutput: '1' },
      { input: '2101', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'Let ways[i] be the number of decodings of the first i digits. The last letter uses either one digit (valid if it is not 0, adding ways[i−1]) or two digits (valid if they form 10 to 26, adding ways[i−2]). Start with ways[0] = 1. O(n). Zeros are the tricky part: "10" has one decoding, "30" has none.',
    solve: (input) => {
      const s = lines(input)[0]; let p2 = 1, p1 = s[0] === '0' ? 0 : 1;
      for (let i = 2; i <= s.length; i++) { let cur = 0; if (s[i - 1] !== '0') cur = p1; const two = Number(s.slice(i - 2, i)); if (two >= 10 && two <= 26) cur = (cur + p2) % MOD; [p2, p1] = [p1, cur]; }
      return String(p1);
    },
    brute: (input) => {
      const s = lines(input)[0];
      const go = (i) => { if (i === s.length) return 1; if (s[i] === '0') return 0; let c = go(i + 1); if (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26) c += go(i + 2); return c; };
      return String(go(0));
    },
    randomInput: () => randWord(rand(1, 10), '0112267'),
  }),
  problem({
    title: 'Edit distance',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Print the minimum number of single-character operations (insert a character, delete a character, or replace a character) needed to turn string a into string b.',
    inputFormat: 'First line: a. Second line: b.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 1000, lowercase letters',
    tests: [
      { input: 'horse\nros', expectedOutput: '3' },
      { input: 'intention\nexecution', expectedOutput: '5' },
      { input: 'a\na', expectedOutput: '0' },
      { input: 'abc\nyabd', expectedOutput: '2' },
    ],
    exampleCount: 2,
    explanation: 'Let D[i][j] be the cost of turning the first i characters of a into the first j of b. If the last characters match, D[i][j] = D[i−1][j−1]. Otherwise take 1 + the best of replace (D[i−1][j−1]), delete (D[i−1][j]) and insert (D[i][j−1]). The first row and column are i and j (delete or insert everything). O(n × m). This is the Levenshtein distance behind spell-checkers and "did you mean".',
    solve: (input) => {
      const [a, b] = lines(input); let prev = [...Array(b.length + 1).keys()];
      for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]);
        prev = cur;
      }
      return String(prev[b.length]);
    },
    // BFS over actual strings: each step applies one operation.
    brute: (input) => {
      const [a, b] = lines(input); const abc = [...new Set(a + b)]; const max = Math.max(a.length, b.length);
      const d = new Map([[a, 0]]); const q = [a];
      for (let h = 0; h < q.length; h++) {
        const s = q[h]; if (s === b) return String(d.get(s)); const nx = [];
        for (let i = 0; i < s.length; i++) { nx.push(s.slice(0, i) + s.slice(i + 1)); for (const c of abc) nx.push(s.slice(0, i) + c + s.slice(i + 1)); }
        if (s.length < max) for (let i = 0; i <= s.length; i++) for (const c of abc) nx.push(s.slice(0, i) + c + s.slice(i));
        for (const t of nx) if (!d.has(t)) { d.set(t, d.get(s) + 1); q.push(t); }
      }
      return '-1';
    },
    bruteOnTests: false, // the search over strings grows exponentially with length
    randomInput: () => `${randWord(rand(1, 4), 'abc')}\n${randWord(rand(1, 4), 'abc')}`,
  }),
  problem({
    title: 'Break a string into dictionary words',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Print YES if the string can be split into a sequence of one or more dictionary words (a word may be used many times), otherwise NO.',
    inputFormat: 'First line: the string. Second line: n. Third line: the n dictionary words.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ length ≤ 1000, 1 ≤ n ≤ 1000, word length ≤ 20',
    tests: [
      { input: 'leetcode\n2\nleet code', expectedOutput: 'YES' },
      { input: 'catsandog\n5\ncats dog sand and cat', expectedOutput: 'NO' },
      { input: 'applepenapple\n2\napple pen', expectedOutput: 'YES' },
      { input: 'a\n1\nb', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'Let ok[i] mean the first i characters can be split. ok[0] is true, and ok[i] is true if for some word w the prefix ending at i ends with w and ok[i − |w|] is true. O(length × n × word length). Plain recursion tries the same suffixes again and again and becomes exponential on inputs like "aaaa…ab".',
    solve: (input) => {
      const l = lines(input); const s = l[0]; const words = l[2].split(/\s+/); const ok = new Array(s.length + 1).fill(false); ok[0] = true;
      for (let i = 1; i <= s.length; i++) ok[i] = words.some((w) => w.length <= i && ok[i - w.length] && s.slice(i - w.length, i) === w);
      return ok[s.length] ? 'YES' : 'NO';
    },
    brute: (input) => {
      const l = lines(input); const s = l[0]; const words = new Set(l[2].split(/\s+/));
      const go = (i) => i === s.length || [...Array(s.length - i).keys()].some((k) => words.has(s.slice(i, i + k + 1)) && go(i + k + 1));
      return go(0) ? 'YES' : 'NO';
    },
    randomInput: () => { const n = rand(1, 3); return `${randWord(rand(1, 8), 'ab')}\n${n}\n${Array.from({ length: n }, () => randWord(rand(1, 3), 'ab')).join(' ')}`; },
  }),
];

module.exports = [...heaps, ...greedy, ...intervals, ...dp];
