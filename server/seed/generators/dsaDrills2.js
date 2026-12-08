// More DSA pattern drills: strings, two pointers, trees and greedy.
// Same structure as dsaDrills.js: one technique per family, one input
// format, a reference solution (solve), an independent second solution
// (brute) and several stories that hide the technique.

const { SERVICE, MID, PRODUCT } = require('../questions/dsaHelpers');

const MIDP = [...MID, ...PRODUCT];
const L = (s) => s.trim().split('\n').map((x) => x.trim());
const N = (s) => (s || '').trim().split(/\s+/).filter(Boolean).map(Number);
const SIZE = { small: 0, medium: 1, large: 2 };
const by = (size, a, b, c) => [a, b, c][SIZE[size]];
const arr = (r, n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi));
const word = (r, n, abc) => Array.from({ length: n }, () => abc[r.int(0, abc.length - 1)]).join('');
const PLAIN = 'The plain version of the pattern.';

// ---- trees, in the level-order format the core problems use (-1 = no node)
const TREE_INPUT = 'First line: the number of entries. Second line: the tree in level order, with -1 for a missing node.';
function parseTree(line) {
  const v = N(line); if (!v.length || v[0] === -1) return null;
  const root = { v: v[0], l: null, r: null }; const q = [root]; let i = 1;
  while (q.length && i < v.length) {
    const cur = q.shift();
    if (i < v.length && v[i] !== -1) { cur.l = { v: v[i], l: null, r: null }; q.push(cur.l); } i++;
    if (i < v.length && v[i] !== -1) { cur.r = { v: v[i], l: null, r: null }; q.push(cur.r); } i++;
  }
  return root;
}
function randTreeText(r, n, lo, hi) {
  // -1 means "no node" in this format, so it is never used as a value.
  const val = () => { let x; do { x = r.int(lo, hi); } while (x === -1); return x; };
  const root = { v: val(), l: null, r: null }; const nodes = [root];
  for (let k = 1; k < n; k++) {
    const free = nodes.flatMap((nd) => [nd.l ? null : [nd, 'l'], nd.r ? null : [nd, 'r']]).filter(Boolean);
    const [p, side] = free[r.int(0, free.length - 1)]; p[side] = { v: val(), l: null, r: null }; nodes.push(p[side]);
  }
  const out = []; const q = [root];
  while (q.length) { const nd = q.shift(); if (!nd) { out.push(-1); continue; } out.push(nd.v); q.push(nd.l, nd.r); }
  while (out[out.length - 1] === -1) out.pop();
  return `${out.length}\n${out.join(' ')}`;
}

const families = [
  // ---------------------------------------------------------------- Strings
  {
    id: 'drill-anagram', topic: 'Strings', companyTier: 'A', companyTags: SERVICE,
    technique: 'character counting',
    constraints: '1 ≤ length ≤ 10^5, lowercase letters',
    explain: 'Two strings are anagrams exactly when every letter appears the same number of times in both. Count the 26 letters of the first string, subtract the counts of the second, and check that everything is back to zero. O(n). Sorting both strings and comparing also works but costs O(n log n).',
    gen(r, size) {
      const n = by(size, r.int(1, 6), r.int(20, 60), r.int(500, 2000)); const a = word(r, n, 'abcdef');
      if (r.int(0, 1)) return `${a}\n${r.shuffle([...a]).join('')}`;
      const b = [...r.shuffle([...a])]; b[r.int(0, b.length - 1)] = 'abcdefg'[r.int(0, 6)];
      return `${a}\n${r.int(0, 3) ? b.join('') : b.join('') + 'a'}`;
    },
    edges: ['a\na', 'ab\nba', 'abc\nabd', 'a\naa', 'aab\nabb'],
    solve: (input) => {
      const [a, b] = L(input); if (a.length !== b.length) return 'NO';
      const c = new Array(26).fill(0); for (let i = 0; i < a.length; i++) { c[a.charCodeAt(i) - 97]++; c[b.charCodeAt(i) - 97]--; }
      return c.every((x) => x === 0) ? 'YES' : 'NO';
    },
    brute: (input) => { const [a, b] = L(input); return [...a].sort().join('') === [...b].sort().join('') ? 'YES' : 'NO'; },
    stories: [
      () => ({
        title: 'Jumbled name tags',
        statement: 'At a fest, a name tag was printed with its letters jumbled. Given the real name and the printed tag, print YES if the tag uses exactly the same letters as the name (each the same number of times), otherwise NO.',
        inputFormat: 'First line: the real name. Second line: the printed tag.',
        outputFormat: 'YES or NO.',
        hint: 'Same letters, same counts, any order.',
      }),
      () => ({
        title: 'Scrambled one-time password',
        statement: 'A bank app shows a one-time code in scrambled order to stop shoulder-surfing. Given the code the server sent and the letters the user typed, print YES if the user typed the same letters in some order, otherwise NO.',
        inputFormat: 'First line: the code sent. Second line: what the user typed.',
        outputFormat: 'YES or NO.',
        hint: 'Order does not matter, only how many of each letter.',
      }),
      () => ({
        title: 'Anagram check',
        statement: 'Print YES if the second string is an anagram of the first (same letters with the same counts), otherwise NO.',
        inputFormat: 'Two lines, one string each.',
        outputFormat: 'YES or NO.',
        hint: PLAIN,
      }),
    ],
  },
  {
    id: 'drill-pattern-count', topic: 'Strings', companyTier: 'B', companyTags: MIDP,
    technique: 'pattern matching (KMP)',
    constraints: '1 ≤ length of text ≤ 10^6, 1 ≤ length of pattern ≤ 10^5, lowercase letters',
    explain: 'Checking the pattern at every position is O(n × m), which is too slow when both are long and the text is repetitive ("aaaa…"). The KMP algorithm first works out, for each prefix of the pattern, its longest proper prefix that is also a suffix. While scanning the text it uses this to fall back without re-reading characters, so the whole search is O(n + m). Matches may overlap.',
    gen(r, size) {
      const n = by(size, r.int(1, 10), r.int(40, 120), r.int(2000, 5000)); const abc = r.int(0, 1) ? 'ab' : 'abc';
      return `${word(r, n, abc)}\n${word(r, r.int(1, by(size, 3, 4, 6)), abc)}`;
    },
    edges: ['aaaa\naa', 'abc\nabcd', 'abababa\naba', 'a\na'],
    solve: (input) => {
      const [s, p] = L(input); const f = new Array(p.length).fill(0);
      for (let i = 1, k = 0; i < p.length; i++) { while (k && p[i] !== p[k]) k = f[k - 1]; if (p[i] === p[k]) k++; f[i] = k; }
      let c = 0; for (let i = 0, k = 0; i < s.length; i++) { while (k && s[i] !== p[k]) k = f[k - 1]; if (s[i] === p[k]) k++; if (k === p.length) { c++; k = f[k - 1]; } }
      return String(c);
    },
    brute: (input) => { const [s, p] = L(input); let c = 0; for (let i = 0; i + p.length <= s.length; i++) if (s.startsWith(p, i)) c++; return String(c); },
    stories: [
      () => ({
        title: 'Counting a gene motif',
        statement: 'A lab stores a DNA-like strand as a string of letters. Count how many times a short motif appears in the strand. Occurrences may overlap ("aa" appears 3 times in "aaaa").',
        inputFormat: 'First line: the strand. Second line: the motif.',
        outputFormat: 'One integer.',
        hint: 'Count (overlapping) occurrences of one string in another.',
      }),
      () => ({
        title: 'Error code in a server log',
        statement: 'A server log has been flattened into one long string. Count how many times a given error code appears in it. Overlapping occurrences all count.',
        inputFormat: 'First line: the log. Second line: the error code.',
        outputFormat: 'One integer.',
        hint: 'Substring search, counting every match.',
      }),
      () => ({
        title: 'Count pattern occurrences',
        statement: 'Print how many times the pattern occurs in the text, counting overlapping occurrences.',
        inputFormat: 'First line: the text. Second line: the pattern.',
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },

  // ---------------------------------------------------------------- Two pointers
  {
    id: 'drill-boats', topic: 'Two Pointers', companyTier: 'B', companyTags: MIDP,
    technique: 'sorting with two pointers',
    constraints: '1 ≤ n ≤ 10^5, 1 ≤ weight ≤ limit ≤ 3 × 10^4',
    explain: 'Sort the weights. The heaviest remaining person needs a seat anyway, so put them in now, and add the lightest remaining person if the two fit together; otherwise the heaviest goes alone (nobody else would fit with them either). Move the two pointers inwards and count trips. O(n log n). Trying all pairings is exponential.',
    gen(r, size) {
      const n = by(size, r.int(1, 6), r.int(8, 11), r.int(12, 14)); const lim = r.int(5, 20);
      return `${n} ${lim}\n${arr(r, n, 1, lim).join(' ')}`;
    },
    edges: ['1 5\n5', '2 5\n2 3', '3 3\n3 3 3', '4 10\n1 9 5 5'],
    solve: (input) => {
      const l = L(input); const [, lim] = N(l[0]); const w = N(l[1]).sort((a, b) => a - b); let i = 0, j = w.length - 1, c = 0;
      while (i <= j) { if (i < j && w[i] + w[j] <= lim) i++; j--; c++; }
      return String(c);
    },
    // Exact answer over subsets: the lowest unseated person rides alone or with any one partner who fits.
    brute: (input) => {
      const l = L(input); const [n, lim] = N(l[0]); const w = N(l[1]); const memo = new Map();
      const f = (mask) => {
        if (mask === (1 << n) - 1) return 0; if (memo.has(mask)) return memo.get(mask);
        let i = 0; while (mask & (1 << i)) i++;
        let best = 1 + f(mask | (1 << i));
        for (let j = i + 1; j < n; j++) if (!(mask & (1 << j)) && w[i] + w[j] <= lim) best = Math.min(best, 1 + f(mask | (1 << i) | (1 << j)));
        memo.set(mask, best); return best;
      };
      return String(f(0));
    },
    stories: [
      (r) => ({
        title: 'Ferry across the backwaters',
        statement: `A small ferry in ${r.pick(['Alleppey', 'Kumarakom', 'Kollam'])} carries at most two passengers per trip, and their total weight must not exceed the ferry's limit. Given everyone's weight, print the minimum number of trips needed to carry everyone across (the ferry returns empty each time).`,
        inputFormat: 'First line: n (passengers) and the weight limit. Second line: the n weights.',
        outputFormat: 'One integer.',
        hint: 'At most two per trip, total within a limit: pair heaviest with lightest.',
      }),
      () => ({
        title: 'Sharing hostel twin rooms',
        statement: 'A hostel has twin rooms. Two students can share a room only if their combined luggage fits the room\'s storage limit; a student may also take a room alone. Print the minimum number of rooms needed for everyone.',
        inputFormat: 'First line: n (students) and the storage limit. Second line: each student\'s luggage.',
        outputFormat: 'One integer.',
        hint: 'Groups of at most two with a sum limit.',
      }),
      () => ({
        title: 'Fewest boats',
        statement: 'Each boat carries at most two people with total weight at most limit. Print the minimum number of boats needed to carry everyone (every weight is at most limit).',
        inputFormat: 'First line: n and limit. Second line: the n weights.',
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },
  {
    id: 'drill-closest-pair', topic: 'Two Pointers', companyTier: 'B', companyTags: MID,
    technique: 'sorting with two pointers',
    constraints: '2 ≤ n ≤ 10^5, −10^6 ≤ value, T ≤ 10^6',
    explain: 'Sort the values and start one pointer at each end. If the pair sums to less than T, only moving the left pointer right can bring it closer; if more, move the right pointer left. Track the best sum (smallest distance to T, and the smaller sum on a tie). Each step drops one element for good, so it is O(n log n) for the sort plus O(n). Trying every pair is O(n²).',
    gen(r, size) { const n = by(size, r.int(2, 6), r.int(20, 50), r.int(200, 400)); return `${n} ${r.int(-30, 60)}\n${arr(r, n, -20, 40).join(' ')}`; },
    edges: ['2 0\n1 -1', '2 10\n1 2', '3 5\n2 2 4', '4 0\n-3 3 -1 1'],
    solve: (input) => {
      const l = L(input); const [, T] = N(l[0]); const a = N(l[1]).sort((x, y) => x - y); let i = 0, j = a.length - 1, best = null;
      while (i < j) {
        const s = a[i] + a[j];
        if (best === null || Math.abs(s - T) < Math.abs(best - T) || (Math.abs(s - T) === Math.abs(best - T) && s < best)) best = s;
        if (s < T) i++; else j--;
      }
      return String(best);
    },
    brute: (input) => {
      const l = L(input); const [, T] = N(l[0]); const a = N(l[1]); let best = null;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const s = a[i] + a[j]; if (best === null || Math.abs(s - T) < Math.abs(best - T) || (Math.abs(s - T) === Math.abs(best - T) && s < best)) best = s; }
      return String(best);
    },
    stories: [
      () => ({
        title: 'Two gifts close to the budget',
        statement: 'You want to buy exactly two different gifts with a total as close as possible to your budget T (it may go a little over or under). Print the total of the best pair. If two totals are equally close, print the smaller one.',
        inputFormat: 'First line: n (gifts) and T. Second line: the n prices.',
        outputFormat: 'One integer.',
        hint: 'Pair sum closest to a target.',
      }),
      () => ({
        title: 'Balancing two weights',
        statement: 'A lab balance needs two weights whose combined reading is as close as possible to T (readings can be negative after calibration). Print the best combined reading; on a tie, print the smaller reading.',
        inputFormat: 'First line: n and T. Second line: the n readings.',
        outputFormat: 'One integer.',
        hint: 'Choose two values with sum nearest a target.',
      }),
      () => ({
        title: 'Closest pair sum',
        statement: 'Choose two different elements whose sum is closest to T. Print that sum; if two sums are equally close, print the smaller.',
        inputFormat: 'First line: n and T. Second line: n integers.',
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },

  // ---------------------------------------------------------------- Trees
  {
    id: 'drill-level-sum', topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    technique: 'level-order traversal (BFS)',
    constraints: '1 ≤ nodes ≤ 10^5, −10^4 ≤ value ≤ 10^4 (other than -1, which marks a missing node)',
    explain: 'Walk the tree level by level with a queue, adding up the values of each level before moving to the next. Keep the level with the largest total, preferring the earlier level on a tie. O(n). A DFS that passes the depth down works too, adding each value into sum[depth].',
    gen(r, size) { return randTreeText(r, by(size, r.int(1, 7), r.int(15, 30), r.int(80, 150)), -9, 20); },
    edges: ['1\n5', '3\n1 2 3', '3\n5 -9 -8', '7\n1 2 -1 3 -1 4 -1'],
    solve: (input) => {
      let q = [parseTree(L(input)[1])]; let lvl = 0, best = -Infinity, bestLvl = 1;
      while (q.length) { lvl++; const s = q.reduce((a, n) => a + n.v, 0); if (s > best) { best = s; bestLvl = lvl; } q = q.flatMap((n) => [n.l, n.r].filter(Boolean)); }
      return String(bestLvl);
    },
    brute: (input) => {
      const sums = []; const go = (n, d) => { if (!n) return; sums[d] = (sums[d] || 0) + n.v; go(n.l, d + 1); go(n.r, d + 1); };
      go(parseTree(L(input)[1]), 0); return String(sums.indexOf(Math.max(...sums)) + 1);
    },
    stories: [
      () => ({
        title: 'Busiest level of the org chart',
        statement: 'A company\'s reporting structure is a binary tree; each node holds the number of tickets that person closed this week (negative after reopened tickets). Levels are numbered from 1 at the CEO. Print the level whose people closed the most tickets in total; on a tie, the higher (smaller-numbered) level.',
        inputFormat: TREE_INPUT,
        outputFormat: 'One integer: the level number.',
        hint: 'Sum each level of a tree, then take the best.',
      }),
      () => ({
        title: 'Richest generation in a family tree',
        statement: 'A family tree is stored as a binary tree; each node is a person\'s donation to a temple fund (negative for a pledge not yet paid). Generation 1 is the root. Print the generation with the largest total donation; on a tie, the earliest generation.',
        inputFormat: TREE_INPUT,
        outputFormat: 'One integer: the generation.',
        hint: 'Per-level totals of a tree.',
      }),
      () => ({
        title: 'Level with the maximum sum',
        statement: 'Print the level (root = level 1) whose node values have the largest sum. If several levels tie, print the smallest level number.',
        inputFormat: TREE_INPUT,
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },
  {
    id: 'drill-path-count', topic: 'Trees', companyTier: 'B', companyTags: MID,
    technique: 'depth-first search with a running sum',
    constraints: '1 ≤ nodes ≤ 10^5, 0 ≤ value ≤ 1000 (other than -1, which marks a missing node), 0 ≤ S ≤ 10^8',
    explain: 'Walk down from the root keeping the total so far. At a leaf (no children), count the path if the total equals S. A node with only one child is not a leaf, so a path must continue to the end. Each node is visited once: O(n). Recursion depth equals the tree height, so very deep trees may need an explicit stack.',
    gen(r, size) { const t = randTreeText(r, by(size, r.int(1, 7), r.int(15, 30), r.int(80, 150)), 0, 5); return `${t}\n${r.int(0, by(size, 12, 20, 30))}`; },
    edges: ['1\n5\n5', '1\n5\n4', '3\n1 2 2\n3', '2\n1 2\n1'],
    solve: (input) => {
      const l = L(input); const S = Number(l[2]); let c = 0;
      const go = (n, s) => { if (!n) return; s += n.v; if (!n.l && !n.r) { if (s === S) c++; return; } go(n.l, s); go(n.r, s); };
      go(parseTree(l[1]), 0); return String(c);
    },
    // List every root-to-leaf path explicitly, then add each one up.
    brute: (input) => {
      const l = L(input); const S = Number(l[2]); const paths = []; const st = [[parseTree(l[1]), []]];
      while (st.length) { const [n, p] = st.pop(); const np = [...p, n.v]; if (!n.l && !n.r) paths.push(np); for (const c of [n.l, n.r]) if (c) st.push([c, np]); }
      return String(paths.filter((p) => p.reduce((a, b) => a + b, 0) === S).length);
    },
    stories: [
      () => ({
        title: 'Trails with exactly the right climb',
        statement: 'A hill\'s trail map is a binary tree: you start at the base (the root) and each junction splits into at most two trails, until a trail ends at a viewpoint (a leaf). Each node is the climb in metres for that stretch. Count the base-to-viewpoint routes whose total climb is exactly S.',
        inputFormat: `${TREE_INPUT} Third line: S.`,
        outputFormat: 'One integer.',
        hint: 'Count root-to-leaf paths with a given sum.',
      }),
      () => ({
        title: 'Quiz paths worth S points',
        statement: 'A quiz is a decision tree: each question (node) is worth some points, and your answer decides which of at most two follow-up questions comes next, until the quiz ends at a leaf. Count the complete paths from the first question to an ending that score exactly S points.',
        inputFormat: `${TREE_INPUT} Third line: S.`,
        outputFormat: 'One integer.',
        hint: 'Root-to-leaf path sums.',
      }),
      () => ({
        title: 'Count root-to-leaf paths with sum S',
        statement: 'Count the paths from the root down to a leaf whose node values add up to exactly S.',
        inputFormat: `${TREE_INPUT} Third line: S.`,
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },

  // ---------------------------------------------------------------- Greedy
  {
    id: 'drill-activity', topic: 'Greedy', companyTier: 'A', companyTags: SERVICE,
    technique: 'greedy by earliest finish time',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ start < end ≤ 10^9',
    explain: 'Sort by end time and keep taking the next item that starts at or after the end of the last one taken. Finishing as early as possible leaves the most room for everything after, so this greedy choice is optimal. O(n log n). Sorting by start time or by duration both fail on simple examples.',
    gen(r, size) {
      const n = by(size, r.int(1, 6), r.int(15, 30), r.int(150, 300));
      return `${n}\n${Array.from({ length: n }, () => { const s = r.int(0, n * 2); return `${s} ${s + r.int(1, 6)}`; }).join('\n')}`;
    },
    edges: ['1\n0 1', '3\n1 2\n2 3\n3 4', '3\n1 10\n2 3\n4 5', '2\n1 5\n1 5'],
    solve: (input) => {
      const l = L(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(N).sort((a, b) => a[1] - b[1]); let c = 0, end = -Infinity;
      for (const [s, e] of iv) if (s >= end) { c++; end = e; }
      return String(c);
    },
    // Longest chain by dynamic programming over start-sorted items: O(n²), no greedy choice.
    brute: (input) => {
      const l = L(input); const n = Number(l[0]); const iv = l.slice(1, n + 1).map(N).sort((a, b) => a[0] - b[0]); const best = new Array(n).fill(1);
      for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) if (iv[j][0] >= iv[i][1]) best[i] = Math.max(best[i], 1 + best[j]);
      return String(Math.max(...best));
    },
    stories: [
      (r) => ({
        title: 'One stage, many acts',
        statement: `The college fest in ${r.pick(['Pune', 'Indore', 'Kochi'])} has one stage and many acts that want a slot; each act has a fixed start and end time. Two acts cannot overlap, but one may start exactly when another ends. Print the largest number of acts that can perform.`,
        inputFormat: 'First line: n (acts). Next n lines: start and end time.',
        outputFormat: 'One integer.',
        hint: 'Most non-overlapping intervals.',
      }),
      () => ({
        title: 'Booking the only projector',
        statement: 'The department has one projector. Faculty request it for fixed time slots. Accept as many requests as possible with no two accepted slots overlapping (back-to-back is fine). Print that number.',
        inputFormat: 'First line: n (requests). Next n lines: start and end.',
        outputFormat: 'One integer.',
        hint: 'Interval scheduling: pick by earliest end.',
      }),
      () => ({
        title: 'Maximum non-overlapping activities',
        statement: 'Select the largest number of activities such that no two overlap. An activity may start at the exact time another ends.',
        inputFormat: 'First line: n. Next n lines: start and end.',
        outputFormat: 'One integer.',
        hint: PLAIN,
      }),
    ],
  },
  {
    id: 'drill-reach-end', topic: 'Greedy', companyTier: 'B', companyTags: MIDP,
    technique: 'greedy farthest reach',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ a[i] ≤ 10^5',
    explain: 'Scan left to right keeping the farthest index reachable so far. If the current index is beyond that, you are stuck: print NO. Otherwise extend the reach with i + a[i]. If the reach ever covers the last index, print YES. O(n). Exploring every jump (BFS or DP) is O(n²) or worse.',
    gen(r, size) { const n = by(size, r.int(1, 7), r.int(20, 50), r.int(200, 400)); return `${n}\n${Array.from({ length: n }, () => (r.int(0, 4) ? r.int(0, 3) : 0)).join(' ')}`; },
    edges: ['1\n0', '2\n0 5', '5\n2 3 1 1 4', '5\n3 2 1 0 4'],
    solve: (input) => {
      const a = N(L(input)[1]); let reach = 0;
      for (let i = 0; i < a.length; i++) { if (i > reach) return 'NO'; reach = Math.max(reach, i + a[i]); }
      return 'YES';
    },
    brute: (input) => {
      const a = N(L(input)[1]); const ok = new Array(a.length).fill(false); ok[0] = true;
      for (let i = 0; i < a.length; i++) if (ok[i]) for (let j = 1; j <= a[i] && i + j < a.length; j++) ok[i + j] = true;
      return ok[a.length - 1] ? 'YES' : 'NO';
    },
    stories: [
      () => ({
        title: 'Stepping stones across a stream',
        statement: 'Stones are laid in a line across a stream. From stone i you can jump forward to any of the next a[i] stones (a stone marked 0 is too slippery to jump from). Starting on the first stone, print YES if you can reach the last stone, otherwise NO.',
        inputFormat: 'First line: n (stones). Second line: a[1] … a[n].',
        outputFormat: 'YES or NO.',
        hint: 'Can the last index be reached with jumps of at most a[i]?',
      }),
      () => ({
        title: 'Metro hops on a day pass',
        statement: 'A metro line has n stations. At station i, the day pass lets you ride forward up to a[i] stations in one go (0 means the pass cannot be used there). Starting at the first station, print YES if you can reach the last station, otherwise NO.',
        inputFormat: 'First line: n. Second line: n integers.',
        outputFormat: 'YES or NO.',
        hint: 'Track the farthest station reachable so far.',
      }),
      () => ({
        title: 'Can you reach the end?',
        statement: 'From index i you can jump forward by any distance from 1 to a[i]. Starting at index 0, print YES if the last index is reachable, otherwise NO.',
        inputFormat: 'First line: n. Second line: n non-negative integers.',
        outputFormat: 'YES or NO.',
        hint: PLAIN,
      }),
    ],
  },
];

module.exports = families;
