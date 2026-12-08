// DSA core batch 3: sliding window, trees and graphs. Tier B/C, the level
// of product-company rounds and the harder service-company tracks.
// 27 problems.
//
// Trees use the standard coding-test format: level order with -1 for a
// missing node. "1 2 3 -1 4" is root 1, children 2 and 3, and 4 as the
// right child of 2. Graphs are "n m" followed by m edges.

const { problem, lines, nums, rand, randArray, randWord, SERVICE, MID, PRODUCT } = require('./dsaHelpers');

const MIDP = [...MID, ...PRODUCT];

// ---------------------------------------------------------------- tree helpers
const TREE_INPUT = 'First line: the number of entries. Second line: the tree in level order, with -1 for a missing node.';

function parseTree(line) {
  const v = nums(line);
  if (!v.length || v[0] === -1) return null;
  const root = { v: v[0], l: null, r: null }; const q = [root]; let i = 1;
  while (q.length && i < v.length) {
    const cur = q.shift();
    if (i < v.length && v[i] !== -1) { cur.l = { v: v[i], l: null, r: null }; q.push(cur.l); } i++;
    if (i < v.length && v[i] !== -1) { cur.r = { v: v[i], l: null, r: null }; q.push(cur.r); } i++;
  }
  return root;
}
const treeOf = (input) => parseTree(lines(input)[1]);

function serialize(root) {
  const out = []; const q = [root];
  while (q.length) { const n = q.shift(); if (!n) { out.push(-1); continue; } out.push(n.v); q.push(n.l, n.r); }
  while (out[out.length - 1] === -1) out.pop();
  return `${out.length}\n${out.join(' ')}`;
}

// Random binary tree with n nodes: attach each new node to a random free slot.
function randTree(n, lo, hi, distinct = false) {
  const used = new Set();
  const val = () => { let x; do { x = rand(lo, hi); } while (distinct && used.has(x)); used.add(x); return x; };
  const root = { v: val(), l: null, r: null }; const nodes = [root];
  for (let k = 1; k < n; k++) {
    const free = nodes.flatMap((nd) => [nd.l ? null : [nd, 'l'], nd.r ? null : [nd, 'r']]).filter(Boolean);
    const [p, side] = free[rand(0, free.length - 1)]; p[side] = { v: val(), l: null, r: null }; nodes.push(p[side]);
  }
  return root;
}
function randBst(n, lo, hi) {
  const vals = [...new Set(randArray(n * 3, lo, hi))].slice(0, n); let root = null;
  const ins = (node, x) => (node ? (x < node.v ? { ...node, l: ins(node.l, x) } : { ...node, r: ins(node.r, x) }) : { v: x, l: null, r: null });
  for (const x of vals) root = ins(root, x);
  return root;
}
const allNodes = (root) => { const out = []; const q = root ? [root] : []; while (q.length) { const n = q.shift(); out.push(n); if (n.l) q.push(n.l); if (n.r) q.push(n.r); } return out; };

// ---------------------------------------------------------------- graph helpers
const GRAPH_INPUT = 'First line: n (nodes, numbered 1 to n) and m (edges). Next m lines: u and v.';
function readGraph(input, directed = false) {
  const l = lines(input); const [n, m] = nums(l[0]); const adj = Array.from({ length: n + 1 }, () => []); const edges = [];
  for (let i = 0; i < m; i++) { const [u, v] = nums(l[1 + i]); edges.push([u, v]); adj[u].push(v); if (!directed) adj[v].push(u); }
  adj.forEach((a) => a.sort((x, y) => x - y));
  return { n, m, adj, edges };
}
// Random simple graph (no self-loops, no repeated edges).
function randGraph(n, m, directed = false) {
  const seen = new Set(); const edges = [];
  for (let tries = 0; edges.length < m && tries < 200; tries++) {
    const u = rand(1, n), v = rand(1, n); if (u === v) continue;
    const key = directed ? `${u}-${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`; if (seen.has(key)) continue;
    seen.add(key); edges.push([u, v]);
  }
  return `${n} ${edges.length}${edges.map(([u, v]) => `\n${u} ${v}`).join('')}`;
}

// ============================ Sliding window (6) ============================
const slidingWindow = [
  problem({
    title: 'First negative in every window',
    topic: 'Sliding Window', companyTier: 'A', companyTags: SERVICE,
    statement: 'For every window of k consecutive elements, print the first negative number in that window, or 0 if the window has no negative number.',
    inputFormat: 'First line: n and k. Second line: n integers.',
    outputFormat: 'n − k + 1 space-separated integers.',
    constraints: '1 ≤ k ≤ n ≤ 10^5',
    tests: [
      { input: '8 3\n12 -1 -7 8 -15 30 16 28', expectedOutput: '-1 -1 -7 -15 -15 0' },
      { input: '1 1\n5', expectedOutput: '0' },
      { input: '3 3\n-4 -2 -9', expectedOutput: '-4' },
      { input: '5 2\n-1 2 3 -4 5', expectedOutput: '-1 0 -4 -4' },
    ],
    exampleCount: 1,
    explanation: 'Keep a queue of the positions of negative numbers inside the current window. When the window slides, drop positions that have fallen out of the left end, and add the new element\'s position if it is negative. The front of the queue is the answer for each window. O(n), instead of rescanning k elements per window.',
    solve: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); const q = []; let h = 0; const out = [];
      for (let i = 0; i < n; i++) { if (a[i] < 0) q.push(i); while (h < q.length && q[h] <= i - k) h++; if (i >= k - 1) out.push(h < q.length ? a[q[h]] : 0); }
      return out.join(' ');
    },
    brute: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); const out = [];
      for (let i = 0; i + k <= n; i++) { const neg = a.slice(i, i + k).find((x) => x < 0); out.push(neg === undefined ? 0 : neg); }
      return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 10); return `${n} ${rand(1, n)}\n${randArray(n, -5, 5).join(' ')}`; },
  }),
  problem({
    title: 'Maximum in every window',
    topic: 'Sliding Window', companyTier: 'C', companyTags: MIDP,
    statement: 'For every window of k consecutive elements, print the largest element in it. n can be 10^5, so O(n × k) is too slow.',
    inputFormat: 'First line: n and k. Second line: n integers.',
    outputFormat: 'n − k + 1 space-separated integers.',
    constraints: '1 ≤ k ≤ n ≤ 10^5, −10^4 ≤ value ≤ 10^4',
    tests: [
      { input: '8 3\n1 3 -1 -3 5 3 6 7', expectedOutput: '3 3 5 5 6 7' },
      { input: '1 1\n1', expectedOutput: '1' },
      { input: '4 2\n9 8 7 6', expectedOutput: '9 8 7' },
      { input: '5 3\n2 2 2 2 2', expectedOutput: '2 2 2' },
    ],
    exampleCount: 1,
    explanation: 'Use a deque of indices whose values are in decreasing order. For each new element, pop smaller values from the back (they can never be a window maximum again), push the new index, and pop the front if it has left the window. The front is the maximum of the current window. Each index enters and leaves once: O(n).',
    solve: (input) => {
      const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); const dq = []; let h = 0; const out = [];
      for (let i = 0; i < n; i++) {
        while (dq.length > h && a[dq[dq.length - 1]] <= a[i]) dq.pop();
        dq.push(i); if (dq[h] <= i - k) h++;
        if (i >= k - 1) out.push(a[dq[h]]);
      }
      return out.join(' ');
    },
    brute: (input) => { const l = lines(input); const [n, k] = nums(l[0]); const a = nums(l[1]); const out = []; for (let i = 0; i + k <= n; i++) out.push(Math.max(...a.slice(i, i + k))); return out.join(' '); },
    randomInput: () => { const n = rand(1, 10); return `${n} ${rand(1, n)}\n${randArray(n, -5, 5).join(' ')}`; },
  }),
  problem({
    title: 'Longest substring with at most k distinct characters',
    topic: 'Sliding Window', companyTier: 'B', companyTags: MIDP,
    statement: 'Print the length of the longest substring that contains at most k distinct characters.',
    inputFormat: 'First line: k. Second line: the string.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ k ≤ 26, 1 ≤ length ≤ 10^5, lowercase letters',
    tests: [
      { input: '2\neceba', expectedOutput: '3' },
      { input: '1\naa', expectedOutput: '2' },
      { input: '3\nabc', expectedOutput: '3' },
      { input: '2\nabaccc', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'Grow a window to the right while counting characters in a hash map. When the window holds more than k distinct characters, shrink it from the left (decrementing counts and removing keys that hit zero) until it is valid again. Track the longest valid window. O(n).',
    solve: (input) => {
      const l = lines(input); const k = Number(l[0]); const s = l[1]; const c = new Map(); let left = 0, best = 0;
      for (let r = 0; r < s.length; r++) {
        c.set(s[r], (c.get(s[r]) || 0) + 1);
        while (c.size > k) { c.set(s[left], c.get(s[left]) - 1); if (!c.get(s[left])) c.delete(s[left]); left++; }
        best = Math.max(best, r - left + 1);
      }
      return String(best);
    },
    brute: (input) => { const l = lines(input); const k = Number(l[0]); const s = l[1]; let best = 0; for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) if (new Set(s.slice(i, j + 1)).size <= k) best = Math.max(best, j - i + 1); return String(best); },
    randomInput: () => `${rand(1, 3)}\n${randWord(rand(1, 10), 'abcd')}`,
  }),
  problem({
    title: 'Find all anagram positions',
    topic: 'Sliding Window', companyTier: 'B', companyTags: MIDP,
    statement: 'Print every starting index (0-based) in s where a substring is an anagram of p, in increasing order. Print -1 if there are none.',
    inputFormat: 'First line: s. Second line: p.',
    outputFormat: 'Space-separated indices, or -1.',
    constraints: '1 ≤ length of s, p ≤ 10^5, lowercase letters',
    tests: [
      { input: 'cbaebabacd\nabc', expectedOutput: '0 6' },
      { input: 'abab\nab', expectedOutput: '0 1 2' },
      { input: 'aaa\nb', expectedOutput: '-1' },
      { input: 'a\naa', expectedOutput: '-1' },
    ],
    exampleCount: 2,
    explanation: 'Slide a window of length |p| over s, keeping letter counts for the window. Moving the window adds one letter and removes one, so the counts update in O(1); compare them with p\'s counts (26 numbers) at every position. O(26 × n). Sorting every window would be O(n × m log m).',
    solve: (input) => {
      const [s, p] = lines(input); if (p.length > s.length) return '-1';
      const need = new Array(26).fill(0), win = new Array(26).fill(0); for (const c of p) need[c.charCodeAt(0) - 97]++;
      const out = [];
      for (let i = 0; i < s.length; i++) {
        win[s.charCodeAt(i) - 97]++; if (i >= p.length) win[s.charCodeAt(i - p.length) - 97]--;
        if (i >= p.length - 1 && win.every((x, j) => x === need[j])) out.push(i - p.length + 1);
      }
      return out.length ? out.join(' ') : '-1';
    },
    brute: (input) => {
      const [s, p] = lines(input); const key = [...p].sort().join(''); const out = [];
      for (let i = 0; i + p.length <= s.length; i++) if ([...s.slice(i, i + p.length)].sort().join('') === key) out.push(i);
      return out.length ? out.join(' ') : '-1';
    },
    randomInput: () => `${randWord(rand(1, 10), 'ab')}\n${randWord(rand(1, 3), 'ab')}`,
  }),
  problem({
    title: 'Longest repeating run after k changes',
    topic: 'Sliding Window', companyTier: 'C', companyTags: MIDP,
    statement: 'You may change at most k characters of an uppercase string to any other uppercase letter. Print the length of the longest substring made of one repeated letter that you can get.',
    inputFormat: 'First line: k. Second line: the string.',
    outputFormat: 'One integer.',
    constraints: '0 ≤ k ≤ length ≤ 10^5, uppercase letters',
    tests: [
      { input: '2\nABAB', expectedOutput: '4' },
      { input: '1\nAABABBA', expectedOutput: '4' },
      { input: '0\nABC', expectedOutput: '1' },
      { input: '0\nAAAA', expectedOutput: '4' },
    ],
    exampleCount: 2,
    explanation: 'A window is fixable if (window length − count of its most common letter) ≤ k: those are the letters you would change. Grow the window to the right, tracking letter counts and the highest count seen; when the window is no longer fixable, move the left end by one. The window never shrinks below the best length found, so the final size is the answer. O(26 × n) or O(n).',
    solve: (input) => {
      const l = lines(input); const k = Number(l[0]); const s = l[1]; const c = new Array(26).fill(0); let left = 0, maxc = 0, best = 0;
      for (let r = 0; r < s.length; r++) {
        maxc = Math.max(maxc, ++c[s.charCodeAt(r) - 65]);
        while (r - left + 1 - maxc > k) { c[s.charCodeAt(left) - 65]--; left++; }
        best = Math.max(best, r - left + 1);
      }
      return String(best);
    },
    brute: (input) => {
      const l = lines(input); const k = Number(l[0]); const s = l[1]; let best = 0;
      for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) {
        const sub = s.slice(i, j + 1); const top = Math.max(...[...new Set(sub)].map((ch) => sub.split(ch).length - 1));
        if (sub.length - top <= k) best = Math.max(best, sub.length);
      }
      return String(best);
    },
    randomInput: () => { const s = randWord(rand(1, 10), 'ABC'); return `${rand(0, s.length)}\n${s}`; },
  }),
  problem({
    title: 'Smallest window containing all letters',
    topic: 'Sliding Window', companyTier: 'C', companyTags: MIDP,
    statement: 'Find the length of the shortest substring of s that contains every character of t (including repeats: if t has two a\'s, the window needs at least two). Print -1 if no such substring exists.',
    inputFormat: 'First line: s. Second line: t.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length of s, t ≤ 10^5, lowercase letters',
    tests: [
      { input: 'adobecodebanc\nabc', expectedOutput: '4' },
      { input: 'a\na', expectedOutput: '1' },
      { input: 'a\naa', expectedOutput: '-1' },
      { input: 'aabdec\nabc', expectedOutput: '5' },
    ],
    exampleCount: 2,
    explanation: 'Count what t needs and track how many required characters the window currently satisfies. Expand the right end until the window covers all of t, then shrink from the left as far as it stays valid, recording the length; repeat. Each pointer moves at most n times: O(n). This is one of the most-asked hard sliding-window problems.',
    solve: (input) => {
      const [s, t] = lines(input); const need = new Map(); for (const c of t) need.set(c, (need.get(c) || 0) + 1);
      let missing = t.length, left = 0, best = Infinity;
      for (let r = 0; r < s.length; r++) {
        if ((need.get(s[r]) || 0) > 0) missing--; need.set(s[r], (need.get(s[r]) || 0) - 1);
        while (missing === 0) {
          best = Math.min(best, r - left + 1);
          need.set(s[left], need.get(s[left]) + 1); if (need.get(s[left]) > 0) missing++; left++;
        }
      }
      return String(best === Infinity ? -1 : best);
    },
    brute: (input) => {
      const [s, t] = lines(input); const cnt = (str) => { const m = {}; for (const c of str) m[c] = (m[c] || 0) + 1; return m; }; const need = cnt(t); let best = Infinity;
      for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) { const have = cnt(s.slice(i, j + 1)); if (Object.keys(need).every((c) => (have[c] || 0) >= need[c])) best = Math.min(best, j - i + 1); }
      return String(best === Infinity ? -1 : best);
    },
    randomInput: () => `${randWord(rand(1, 10), 'abc')}\n${randWord(rand(1, 3), 'abc')}`,
  }),
];

// ============================ Trees (11) ============================
const trees = [
  problem({
    title: 'Height of a binary tree',
    topic: 'Trees', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the height of a binary tree: the number of nodes on the longest path from the root down to a leaf.',
    inputFormat: TREE_INPUT,
    outputFormat: 'One integer.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n3 9 20 -1 -1 15 7', expectedOutput: '3' },
      { input: '1\n1', expectedOutput: '1' },
      { input: '7\n1 2 -1 3 -1 4 -1', expectedOutput: '4' },
      { input: '3\n1 2 3', expectedOutput: '2' },
    ],
    exampleCount: 1,
    explanation: 'Recursively: the height of a tree is 1 + the larger of its left and right subtree heights, and an empty tree has height 0. O(n). For very deep trees an iterative level-by-level (BFS) count avoids stack overflow. Some books count edges instead of nodes, so always check which the question wants.',
    solve: (input) => { const h = (n) => (n ? 1 + Math.max(h(n.l), h(n.r)) : 0); return String(h(treeOf(input))); },
    brute: (input) => { let q = [treeOf(input)], d = 0; while (q.length) { d++; q = q.flatMap((n) => [n.l, n.r].filter(Boolean)); } return String(d); },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Count the leaves',
    topic: 'Trees', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the number of leaf nodes (nodes with no children) in a binary tree.',
    inputFormat: TREE_INPUT,
    outputFormat: 'One integer.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n3 9 20 -1 -1 15 7', expectedOutput: '3' },
      { input: '1\n5', expectedOutput: '1' },
      { input: '5\n1 2 -1 3 -1', expectedOutput: '1' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '4' },
    ],
    exampleCount: 1,
    explanation: 'Recursively: a node with no children counts 1; otherwise add the leaf counts of its two subtrees. An empty subtree contributes 0. O(n).',
    solve: (input) => { const c = (n) => (!n ? 0 : !n.l && !n.r ? 1 : c(n.l) + c(n.r)); return String(c(treeOf(input))); },
    brute: (input) => String(allNodes(treeOf(input)).filter((n) => !n.l && !n.r).length),
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Inorder, preorder and postorder',
    topic: 'Trees', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the inorder, preorder and postorder traversals of a binary tree, one per line.',
    inputFormat: TREE_INPUT,
    outputFormat: 'Three lines: inorder, preorder, postorder.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '4 2 5 1 6 3 7\n1 2 4 5 3 6 7\n4 5 2 6 7 3 1' },
      { input: '1\n9', expectedOutput: '9\n9\n9' },
      { input: '3\n1 -1 2', expectedOutput: '1 2\n1 2\n2 1' },
      { input: '5\n1 2 -1 3 -1', expectedOutput: '3 2 1\n1 2 3\n3 2 1' },
    ],
    exampleCount: 1,
    explanation: 'All three visit the left subtree before the right; they differ only in when the node itself is visited: inorder = left, node, right; preorder = node, left, right; postorder = left, right, node. Each is a three-line recursive function, O(n). Interviewers often follow up by asking for the iterative version with an explicit stack.',
    solve: (input) => {
      const t = treeOf(input); const ino = [], pre = [], post = [];
      const go = (n) => { if (!n) return; pre.push(n.v); go(n.l); ino.push(n.v); go(n.r); post.push(n.v); };
      go(t); return [ino, pre, post].map((a) => a.join(' ')).join('\n');
    },
    brute: (input) => {
      const t = treeOf(input);
      const inorder = () => { const out = [], st = []; let cur = t; while (cur || st.length) { while (cur) { st.push(cur); cur = cur.l; } cur = st.pop(); out.push(cur.v); cur = cur.r; } return out; };
      const preorder = () => { const out = [], st = [t]; while (st.length) { const n = st.pop(); out.push(n.v); if (n.r) st.push(n.r); if (n.l) st.push(n.l); } return out; };
      const postorder = () => { const out = [], st = [t]; while (st.length) { const n = st.pop(); out.push(n.v); if (n.l) st.push(n.l); if (n.r) st.push(n.r); } return out.reverse(); };
      return [inorder(), preorder(), postorder()].map((a) => a.join(' ')).join('\n');
    },
    randomInput: () => serialize(randTree(rand(1, 9), 1, 9)),
  }),
  problem({
    title: 'Level order, one level per line',
    topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    statement: 'Print the nodes of a binary tree level by level, from left to right, with each level on its own line.',
    inputFormat: TREE_INPUT,
    outputFormat: 'One line per level.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n3 9 20 -1 -1 15 7', expectedOutput: '3\n9 20\n15 7' },
      { input: '1\n1', expectedOutput: '1' },
      { input: '5\n1 2 -1 3 -1', expectedOutput: '1\n2\n3' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '1\n2 3\n4 5 6 7' },
    ],
    exampleCount: 1,
    explanation: 'Breadth-first search with a queue. To separate levels, note the queue size at the start of each level and process exactly that many nodes, adding their children for the next level. O(n).',
    solve: (input) => { let q = [treeOf(input)]; const out = []; while (q.length) { out.push(q.map((n) => n.v).join(' ')); q = q.flatMap((n) => [n.l, n.r].filter(Boolean)); } return out.join('\n'); },
    brute: (input) => { const lv = []; const go = (n, d) => { if (!n) return; (lv[d] = lv[d] || []).push(n.v); go(n.l, d + 1); go(n.r, d + 1); }; go(treeOf(input), 0); return lv.map((a) => a.join(' ')).join('\n'); },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Left view of a tree',
    topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    statement: 'Print the nodes visible when looking at the binary tree from its left side: the first node of every level, from top to bottom.',
    inputFormat: TREE_INPUT,
    outputFormat: 'The visible nodes, space-separated.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n1 2 3 -1 5 -1 4', expectedOutput: '1 2 5' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '3\n1 -1 3', expectedOutput: '1 3' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '1 2 4' },
    ],
    exampleCount: 1,
    explanation: 'Do a level-order traversal and take the first node of each level. Alternatively, a preorder DFS that visits the left child first: the first node reached at each depth is visible. O(n). A node in the right subtree is visible when the left subtree is shallower, as in the first example.',
    solve: (input) => { let q = [treeOf(input)]; const out = []; while (q.length) { out.push(q[0].v); q = q.flatMap((n) => [n.l, n.r].filter(Boolean)); } return out.join(' '); },
    brute: (input) => { const out = []; const go = (n, d) => { if (!n) return; if (out.length === d) out.push(n.v); go(n.l, d + 1); go(n.r, d + 1); }; go(treeOf(input), 0); return out.join(' '); },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Diameter of a binary tree',
    topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    statement: 'The diameter is the number of edges on the longest path between any two nodes. The path does not have to pass through the root. Print the diameter.',
    inputFormat: TREE_INPUT,
    outputFormat: 'One integer.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '5\n1 2 3 4 5', expectedOutput: '3' },
      { input: '1\n1', expectedOutput: '0' },
      { input: '2\n1 2', expectedOutput: '1' },
      { input: '11\n1 2 -1 3 4 5 -1 -1 6 7 -1', expectedOutput: '5' },
    ],
    exampleCount: 1,
    explanation: 'In one post-order pass, compute each node\'s height. The longest path that bends at a node has length height(left) + height(right) edges; keep the maximum over all nodes. O(n). Recomputing heights separately for every node is O(n²). The last example shows a diameter that doesn\'t touch the root.',
    solve: (input) => { let best = 0; const h = (n) => { if (!n) return 0; const a = h(n.l), b = h(n.r); best = Math.max(best, a + b); return 1 + Math.max(a, b); }; h(treeOf(input)); return String(best); },
    // BFS from every node over the tree as an undirected graph; take the largest distance.
    brute: (input) => {
      const nodes = allNodes(treeOf(input)); const nb = new Map(nodes.map((n) => [n, []]));
      for (const n of nodes) for (const c of [n.l, n.r]) if (c) { nb.get(n).push(c); nb.get(c).push(n); }
      let best = 0;
      for (const s of nodes) { const d = new Map([[s, 0]]); const q = [s]; for (let h = 0; h < q.length; h++) for (const x of nb.get(q[h])) if (!d.has(x)) { d.set(x, d.get(q[h]) + 1); q.push(x); best = Math.max(best, d.get(x)); } }
      return String(best);
    },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Is the tree height-balanced?',
    topic: 'Trees', companyTier: 'B', companyTags: MID,
    statement: 'A binary tree is height-balanced if, at every node, the heights of the left and right subtrees differ by at most 1. Print YES or NO.',
    inputFormat: TREE_INPUT,
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n3 9 20 -1 -1 15 7', expectedOutput: 'YES' },
      { input: '9\n1 2 2 3 3 -1 -1 4 4', expectedOutput: 'NO' },
      { input: '1\n1', expectedOutput: 'YES' },
      { input: '7\n1 2 2 3 -1 -1 3', expectedOutput: 'YES' },
      { input: '5\n1 2 -1 3 -1', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'Compute heights bottom-up and check the balance condition at the same time: return the height, or −1 as soon as any subtree is unbalanced. O(n). Checking only the root is wrong (the condition applies at every node), and recomputing heights for every node separately is O(n²).',
    solve: (input) => { const h = (n) => { if (!n) return 0; const a = h(n.l), b = h(n.r); if (a < 0 || b < 0 || Math.abs(a - b) > 1) return -1; return 1 + Math.max(a, b); }; return h(treeOf(input)) >= 0 ? 'YES' : 'NO'; },
    brute: (input) => { const ht = (n) => (n ? 1 + Math.max(ht(n.l), ht(n.r)) : 0); return allNodes(treeOf(input)).every((n) => Math.abs(ht(n.l) - ht(n.r)) <= 1) ? 'YES' : 'NO'; },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
  problem({
    title: 'Is it a valid binary search tree?',
    topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    statement: 'In a valid binary search tree, every value in a node\'s left subtree is strictly smaller than the node, and every value in its right subtree is strictly larger. Print YES if the tree is a valid BST, otherwise NO.',
    inputFormat: TREE_INPUT,
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ nodes ≤ 10^4, −10^9 ≤ value ≤ 10^9 (values other than -1)',
    tests: [
      { input: '3\n2 1 3', expectedOutput: 'YES' },
      { input: '7\n5 1 4 -1 -1 3 6', expectedOutput: 'NO' },
      { input: '7\n5 4 6 -1 -1 3 7', expectedOutput: 'NO' },
      { input: '2\n1 1', expectedOutput: 'NO' },
      { input: '1\n7', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Checking each node only against its own children is the classic bug: in "5 4 6 -1 -1 3 7", node 3 sits under 6 correctly but is in 5\'s right subtree, so the tree is invalid. Instead pass down the allowed range (low, high): the root allows anything, a left child narrows high to the parent\'s value, a right child narrows low. O(n). Equivalently, an inorder traversal must be strictly increasing.',
    solve: (input) => { const ok = (n, lo, hi) => !n || (n.v > lo && n.v < hi && ok(n.l, lo, n.v) && ok(n.r, n.v, hi)); return ok(treeOf(input), -Infinity, Infinity) ? 'YES' : 'NO'; },
    brute: (input) => { const vals = []; const go = (n) => { if (!n) return; go(n.l); vals.push(n.v); go(n.r); }; go(treeOf(input)); return vals.every((v, i) => i === 0 || v > vals[i - 1]) ? 'YES' : 'NO'; },
    randomInput: () => {
      const t = randBst(rand(1, 8), 1, 30);
      if (Math.random() < 0.5) { const ns = allNodes(t); ns[rand(0, ns.length - 1)].v = rand(1, 30); }
      return serialize(t);
    },
  }),
  problem({
    title: 'Lowest common ancestor',
    topic: 'Trees', companyTier: 'C', companyTags: MIDP,
    statement: 'Given a binary tree with distinct values and two values p and q that are both in the tree, print the value of their lowest common ancestor: the deepest node that has both p and q in its subtree (a node counts as its own descendant).',
    inputFormat: 'First line: the number of entries. Second line: the tree in level order (-1 for a missing node). Third line: p and q.',
    outputFormat: 'One integer.',
    constraints: '2 ≤ nodes ≤ 10^4, values distinct',
    tests: [
      { input: '11\n3 5 1 6 2 0 8 -1 -1 7 4\n5 1', expectedOutput: '3' },
      { input: '11\n3 5 1 6 2 0 8 -1 -1 7 4\n5 4', expectedOutput: '5' },
      { input: '2\n1 2\n1 2', expectedOutput: '1' },
      { input: '11\n3 5 1 6 2 0 8 -1 -1 7 4\n7 6', expectedOutput: '5' },
    ],
    exampleCount: 2,
    explanation: 'Recurse: if the current node is p or q, return it. Otherwise ask both subtrees. If both return something, p and q are on different sides, so this node is the LCA; if only one side returns something, pass that up. O(n). The second example shows that a node can be its own ancestor.',
    solve: (input) => {
      const l = lines(input); const t = parseTree(l[1]); const [p, q] = nums(l[2]);
      const go = (n) => { if (!n || n.v === p || n.v === q) return n; const a = go(n.l), b = go(n.r); return a && b ? n : a || b; };
      return String(go(t).v);
    },
    // Root-to-node paths, then the last node they share.
    brute: (input) => {
      const l = lines(input); const t = parseTree(l[1]); const [p, q] = nums(l[2]);
      const path = (n, x, acc) => { if (!n) return null; const nxt = [...acc, n.v]; if (n.v === x) return nxt; return path(n.l, x, nxt) || path(n.r, x, nxt); };
      const a = path(t, p, []), b = path(t, q, []); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return String(a[i - 1]);
    },
    randomInput: () => { const t = randTree(rand(2, 10), 1, 40, true); const vals = allNodes(t).map((n) => n.v); const p = vals[rand(0, vals.length - 1)]; const q = vals[rand(0, vals.length - 1)]; return `${serialize(t)}\n${p} ${q}`; },
  }),
  problem({
    title: 'Root-to-leaf path with a given sum',
    topic: 'Trees', companyTier: 'B', companyTags: MID,
    statement: 'Print YES if some path from the root down to a leaf has node values adding up to exactly S, otherwise NO.',
    inputFormat: 'First line: the number of entries. Second line: the tree in level order (-1 for a missing node; other values are non-negative). Third line: S.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ nodes ≤ 10^4, 0 ≤ value ≤ 1000',
    tests: [
      { input: '13\n5 4 8 11 -1 13 4 7 2 -1 -1 -1 1\n22', expectedOutput: 'YES' },
      { input: '3\n1 2 3\n5', expectedOutput: 'NO' },
      { input: '2\n1 2\n1', expectedOutput: 'NO' },
      { input: '1\n7\n7', expectedOutput: 'YES' },
    ],
    exampleCount: 1,
    explanation: 'Walk down from the root subtracting each node\'s value from S; at a leaf, check whether exactly 0 remains. Only leaves count as path ends: in "1 2" with S = 1, the root alone is not a valid path because it has a child. O(n).',
    solve: (input) => {
      const l = lines(input); const t = parseTree(l[1]); const S = Number(l[2]);
      const go = (n, r) => (!n ? false : !n.l && !n.r ? r === n.v : go(n.l, r - n.v) || go(n.r, r - n.v));
      return go(t, S) ? 'YES' : 'NO';
    },
    brute: (input) => {
      const l = lines(input); const S = Number(l[2]); const st = [[parseTree(l[1]), 0]];
      while (st.length) { const [n, s] = st.pop(); const t = s + n.v; if (!n.l && !n.r && t === S) return 'YES'; for (const c of [n.l, n.r]) if (c) st.push([c, t]); }
      return 'NO';
    },
    randomInput: () => `${serialize(randTree(rand(1, 9), 0, 6))}\n${rand(0, 18)}`,
  }),
  problem({
    title: 'Zigzag level order',
    topic: 'Trees', companyTier: 'B', companyTags: MIDP,
    statement: 'Print the binary tree level by level, alternating direction: the first level left to right, the second right to left, and so on. Each level goes on its own line.',
    inputFormat: TREE_INPUT,
    outputFormat: 'One line per level.',
    constraints: '1 ≤ nodes ≤ 10^4',
    tests: [
      { input: '7\n3 9 20 -1 -1 15 7', expectedOutput: '3\n20 9\n15 7' },
      { input: '1\n1', expectedOutput: '1' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '1\n3 2\n4 5 6 7' },
      { input: '5\n1 2 -1 3 -1', expectedOutput: '1\n2\n3' },
    ],
    exampleCount: 1,
    explanation: 'Do a normal level-order traversal, but reverse every second level before printing it (or fill each level from the opposite end with a deque). The order in which children are added to the queue never changes; only the printing direction does. O(n).',
    solve: (input) => { let q = [treeOf(input)]; const out = []; let flip = false; while (q.length) { const v = q.map((n) => n.v); out.push((flip ? v.reverse() : v).join(' ')); flip = !flip; q = q.flatMap((n) => [n.l, n.r].filter(Boolean)); } return out.join('\n'); },
    brute: (input) => { const lv = []; const go = (n, d) => { if (!n) return; (lv[d] = lv[d] || []).push(n.v); go(n.l, d + 1); go(n.r, d + 1); }; go(treeOf(input), 0); return lv.map((a, i) => (i % 2 ? [...a].reverse() : a).join(' ')).join('\n'); },
    randomInput: () => serialize(randTree(rand(1, 10), 1, 9)),
  }),
];

// ============================ Graphs (10) ============================
const graphs = [
  problem({
    title: 'Breadth-first traversal',
    topic: 'Graphs', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the order in which a breadth-first search (BFS) starting from node 1 visits the nodes of an undirected graph. When a node has several unvisited neighbours, visit them in increasing order. Only nodes reachable from 1 are printed.',
    inputFormat: GRAPH_INPUT,
    outputFormat: 'The visit order, space-separated.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '5 4\n1 2\n1 3\n2 4\n3 5', expectedOutput: '1 2 3 4 5' },
      { input: '1 0', expectedOutput: '1' },
      { input: '4 3\n1 4\n1 2\n4 3', expectedOutput: '1 2 4 3' },
      { input: '4 1\n2 3', expectedOutput: '1' },
    ],
    exampleCount: 1,
    explanation: 'Put node 1 in a queue and mark it visited. Repeatedly take the front node, print it, and add each unvisited neighbour (sorted ascending) to the back of the queue, marking it visited when it is added. Marking on add, not on removal, stops a node from entering the queue twice. O(n + m log m) with the sorting.',
    solve: (input) => { const { n, adj } = readGraph(input); const seen = new Array(n + 1).fill(false); seen[1] = true; const q = [1]; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (!seen[v]) { seen[v] = true; q.push(v); } return q.join(' '); },
    // Same rule on an adjacency matrix, scanning neighbours by index.
    brute: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const M = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(false));
      for (let i = 0; i < m; i++) { const [u, v] = nums(l[1 + i]); M[u][v] = M[v][u] = true; }
      const seen = new Array(n + 1).fill(false); seen[1] = true; const q = [1];
      for (let h = 0; h < q.length; h++) for (let v = 1; v <= n; v++) if (M[q[h]][v] && !seen[v]) { seen[v] = true; q.push(v); }
      return q.join(' ');
    },
    randomInput: () => { const n = rand(1, 8); return randGraph(n, rand(0, n + 2)); },
  }),
  problem({
    title: 'Depth-first traversal',
    topic: 'Graphs', companyTier: 'A', companyTags: SERVICE,
    statement: 'Print the order in which a recursive depth-first search (DFS) starting from node 1 visits the nodes of an undirected graph. Always go to the smallest unvisited neighbour first. Only nodes reachable from 1 are printed.',
    inputFormat: GRAPH_INPUT,
    outputFormat: 'The visit order, space-separated.',
    constraints: '1 ≤ n ≤ 10^4, 0 ≤ m ≤ 10^5',
    tests: [
      { input: '5 4\n1 2\n1 3\n2 4\n3 5', expectedOutput: '1 2 4 3 5' },
      { input: '1 0', expectedOutput: '1' },
      { input: '4 4\n1 2\n2 3\n3 4\n4 1', expectedOutput: '1 2 3 4' },
      { input: '3 1\n2 3', expectedOutput: '1' },
    ],
    exampleCount: 1,
    explanation: 'Visit a node, mark it, then recursively visit each of its unvisited neighbours in increasing order. DFS goes as deep as possible before backtracking, so in the first example it reaches 4 (via 2) before 3; BFS would visit 3 first. O(n + m).',
    solve: (input) => { const { n, adj } = readGraph(input); const seen = new Array(n + 1).fill(false); const out = []; const go = (u) => { seen[u] = true; out.push(u); for (const v of adj[u]) if (!seen[v]) go(v); }; go(1); return out.join(' '); },
    // Iterative: push neighbours largest-first, mark when popped.
    brute: (input) => {
      const { n, adj } = readGraph(input); const seen = new Array(n + 1).fill(false); const out = []; const st = [1];
      while (st.length) { const u = st.pop(); if (seen[u]) continue; seen[u] = true; out.push(u); for (let i = adj[u].length - 1; i >= 0; i--) if (!seen[adj[u][i]]) st.push(adj[u][i]); }
      return out.join(' ');
    },
    randomInput: () => { const n = rand(1, 8); return randGraph(n, rand(0, n + 2)); },
  }),
  problem({
    title: 'Fewest hops from 1 to n',
    topic: 'Graphs', companyTier: 'B', companyTags: MID,
    statement: 'In an undirected graph, print the minimum number of edges on a path from node 1 to node n, or -1 if node n cannot be reached.',
    inputFormat: GRAPH_INPUT,
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '5 5\n1 2\n2 3\n3 5\n1 4\n4 5', expectedOutput: '2' },
      { input: '1 0', expectedOutput: '0' },
      { input: '3 1\n1 2', expectedOutput: '-1' },
      { input: '4 3\n1 2\n2 3\n3 4', expectedOutput: '3' },
    ],
    exampleCount: 1,
    explanation: 'Every edge costs the same, so BFS from node 1 finds shortest distances: the first time a node is reached is via a shortest path. Record dist[v] = dist[u] + 1 when v is first discovered and print dist[n]. O(n + m). DFS does not give shortest paths.',
    solve: (input) => { const { n, adj } = readGraph(input); const d = new Array(n + 1).fill(-1); d[1] = 0; const q = [1]; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) { d[v] = d[q[h]] + 1; q.push(v); } return String(d[n]); },
    // Bellman-Ford with unit weights.
    brute: (input) => {
      const { n, edges } = readGraph(input); const d = new Array(n + 1).fill(Infinity); d[1] = 0;
      for (let k = 0; k < n; k++) for (const [u, v] of edges) { if (d[u] + 1 < d[v]) d[v] = d[u] + 1; if (d[v] + 1 < d[u]) d[u] = d[v] + 1; }
      return String(d[n] === Infinity ? -1 : d[n]);
    },
    randomInput: () => { const n = rand(1, 8); return randGraph(n, rand(0, n + 2)); },
  }),
  problem({
    title: 'Cycle in an undirected graph',
    topic: 'Graphs', companyTier: 'B', companyTags: MIDP,
    statement: 'Print YES if the undirected graph (no self-loops, no repeated edges) contains a cycle, otherwise NO. The graph may be disconnected.',
    inputFormat: GRAPH_INPUT,
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '4 4\n1 2\n2 3\n3 4\n4 2', expectedOutput: 'YES' },
      { input: '4 3\n1 2\n2 3\n3 4', expectedOutput: 'NO' },
      { input: '1 0', expectedOutput: 'NO' },
      { input: '6 4\n1 2\n3 4\n4 5\n5 3', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Run DFS from every unvisited node, remembering the parent you came from. Reaching an already-visited neighbour that is not your parent means a cycle. Start from every unvisited node, because the cycle may be in a different component (last example). O(n + m). Union-find works too: an edge joining two nodes already in the same set closes a cycle.',
    solve: (input) => {
      const { n, adj } = readGraph(input); const seen = new Array(n + 1).fill(false);
      for (let s = 1; s <= n; s++) {
        if (seen[s]) continue; seen[s] = true; const st = [[s, 0]];
        while (st.length) { const [u, p] = st.pop(); for (const v of adj[u]) { if (v === p) continue; if (seen[v]) return 'YES'; seen[v] = true; st.push([v, u]); } }
      }
      return 'NO';
    },
    brute: (input) => { const { n, edges } = readGraph(input); const par = Array.from({ length: n + 1 }, (_, i) => i); const f = (x) => (par[x] === x ? x : (par[x] = f(par[x]))); for (const [u, v] of edges) { if (f(u) === f(v)) return 'YES'; par[f(u)] = f(v); } return 'NO'; },
    randomInput: () => { const n = rand(1, 7); return randGraph(n, rand(0, n)); },
  }),
  problem({
    title: 'Cycle in a directed graph',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'Print YES if the directed graph contains a cycle, otherwise NO. Edge "u v" goes from u to v.',
    inputFormat: GRAPH_INPUT,
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '3 3\n1 2\n2 3\n3 1', expectedOutput: 'YES' },
      { input: '3 3\n1 2\n1 3\n2 3', expectedOutput: 'NO' },
      { input: '4 4\n1 2\n2 3\n3 4\n4 2', expectedOutput: 'YES' },
      { input: '2 0', expectedOutput: 'NO' },
    ],
    exampleCount: 2,
    explanation: 'The undirected "visited but not my parent" trick fails here: in the second example node 3 is reached twice, yet there is no cycle. Instead, colour nodes white (unvisited), grey (on the current DFS path) and black (finished). Meeting a grey node means you came back to your own path: a cycle. O(n + m). Kahn\'s algorithm also works: if a topological sort cannot include every node, there is a cycle.',
    solve: (input) => {
      const { n, adj } = readGraph(input, true); const col = new Array(n + 1).fill(0);
      const dfs = (u) => { col[u] = 1; for (const v of adj[u]) { if (col[v] === 1) return true; if (col[v] === 0 && dfs(v)) return true; } col[u] = 2; return false; };
      for (let s = 1; s <= n; s++) if (col[s] === 0 && dfs(s)) return 'YES';
      return 'NO';
    },
    brute: (input) => {
      const { n, adj } = readGraph(input, true); const indeg = new Array(n + 1).fill(0); for (let u = 1; u <= n; u++) for (const v of adj[u]) indeg[v]++;
      const q = []; for (let u = 1; u <= n; u++) if (!indeg[u]) q.push(u);
      for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (--indeg[v] === 0) q.push(v);
      return q.length === n ? 'NO' : 'YES';
    },
    randomInput: () => { const n = rand(1, 7); return randGraph(n, rand(0, n + 1), true); },
  }),
  problem({
    title: 'Course order',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'There are n courses numbered 1 to n. A pair "u v" means course u must be finished before course v. Print an order in which all courses can be taken; if several orders exist, print the lexicographically smallest one. Print -1 if it is impossible (the prerequisites form a cycle).',
    inputFormat: 'First line: n and m. Next m lines: u and v (u before v).',
    outputFormat: 'The order, space-separated, or -1.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '4 3\n1 2\n1 3\n3 4', expectedOutput: '1 2 3 4' },
      { input: '3 2\n3 1\n2 1', expectedOutput: '2 3 1' },
      { input: '2 2\n1 2\n2 1', expectedOutput: '-1' },
      { input: '3 0', expectedOutput: '1 2 3' },
    ],
    exampleCount: 2,
    explanation: 'This is topological sorting with Kahn\'s algorithm: count each course\'s incoming prerequisites and start with the courses that have none. To get the smallest order, always take the smallest available course (a min-heap), then lower the counts of the courses it unlocks. If you finish before placing all n courses, the rest are stuck in a cycle. O((n + m) log n).',
    solve: (input) => {
      const { n, adj } = readGraph(input, true); const indeg = new Array(n + 1).fill(0); for (let u = 1; u <= n; u++) for (const v of adj[u]) indeg[v]++;
      const heap = []; const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p] <= heap[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const t = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let s = i; if (a < heap.length && heap[a] < heap[s]) s = a; if (b < heap.length && heap[b] < heap[s]) s = b; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return t; };
      for (let u = 1; u <= n; u++) if (!indeg[u]) push(u);
      const out = []; while (heap.length) { const u = pop(); out.push(u); for (const v of adj[u]) if (--indeg[v] === 0) push(v); }
      return out.length === n ? out.join(' ') : '-1';
    },
    // Try orders in lexicographic sequence; the first valid one wins.
    brute: (input) => {
      const { n, edges } = readGraph(input, true); let found = null;
      const go = (order, rest) => {
        if (found) return;
        if (!rest.length) { const pos = {}; order.forEach((x, i) => { pos[x] = i; }); if (edges.every(([u, v]) => pos[u] < pos[v])) found = order; return; }
        rest.forEach((x, i) => go([...order, x], rest.filter((_, j) => j !== i)));
      };
      go([], [...Array(n).keys()].map((i) => i + 1));
      return found ? found.join(' ') : '-1';
    },
    randomInput: () => { const n = rand(1, 6); return randGraph(n, rand(0, n + 1), true); },
  }),
  problem({
    title: 'Two teams with no rivals together',
    topic: 'Graphs', companyTier: 'B', companyTags: MIDP,
    statement: 'n players and m rival pairs. Can the players be split into two teams so that no two rivals are on the same team? In graph terms: is the graph bipartite? Print YES or NO.',
    inputFormat: 'First line: n and m. Next m lines: two rival players.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '4 4\n1 2\n2 3\n3 4\n4 1', expectedOutput: 'YES' },
      { input: '3 3\n1 2\n2 3\n3 1', expectedOutput: 'NO' },
      { input: '2 0', expectedOutput: 'YES' },
      { input: '5 3\n1 2\n3 4\n4 5', expectedOutput: 'YES' },
    ],
    exampleCount: 2,
    explanation: 'Colour the graph with two colours using BFS: give the start colour 0 and every neighbour the opposite colour. If an edge ever joins two nodes of the same colour, it is impossible. Repeat from every uncoloured node, since the graph may be disconnected. O(n + m). A graph is bipartite exactly when it has no odd-length cycle, which is why the triangle fails.',
    solve: (input) => {
      const { n, adj } = readGraph(input); const c = new Array(n + 1).fill(-1);
      for (let s = 1; s <= n; s++) { if (c[s] >= 0) continue; c[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) { if (c[v] < 0) { c[v] = 1 - c[q[h]]; q.push(v); } else if (c[v] === c[q[h]]) return 'NO'; } }
      return 'YES';
    },
    brute: (input) => { const { n, edges } = readGraph(input); for (let mask = 0; mask < 1 << n; mask++) if (edges.every(([u, v]) => ((mask >> (u - 1)) & 1) !== ((mask >> (v - 1)) & 1))) return 'YES'; return 'NO'; },
    randomInput: () => { const n = rand(1, 7); return randGraph(n, rand(0, n + 1)); },
  }),
  problem({
    title: 'Rotting oranges',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'In a grid, 0 is an empty cell, 1 a fresh orange and 2 a rotten orange. Every minute, each fresh orange next to a rotten one (up, down, left, right) becomes rotten. Print the minutes until no fresh orange remains, or -1 if some orange never rots.',
    inputFormat: 'First line: rows and columns. Next lines: the grid values.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ rows, columns ≤ 500',
    tests: [
      { input: '3 3\n2 1 1\n1 1 0\n0 1 1', expectedOutput: '4' },
      { input: '3 3\n2 1 1\n0 1 1\n1 0 1', expectedOutput: '-1' },
      { input: '1 2\n0 2', expectedOutput: '0' },
      { input: '1 3\n2 1 2', expectedOutput: '1' },
    ],
    exampleCount: 2,
    explanation: 'Multi-source BFS: put every rotten orange in the queue at time 0, then spread one layer per minute. The answer is the time of the last orange to rot; if any fresh orange is left at the end, print −1. Starting all rotten oranges together matters: a BFS from each rotten orange separately overcounts the time. O(rows × columns).',
    solve: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums); const q = []; let fresh = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { if (g[i][j] === 2) q.push([i, j, 0]); if (g[i][j] === 1) fresh++; }
      let t = 0;
      for (let h = 0; h < q.length; h++) {
        const [x, y, d] = q[h]; t = Math.max(t, d);
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === 1) { g[a][b] = 2; fresh--; q.push([a, b, d + 1]); }
      }
      return String(fresh ? -1 : t);
    },
    // Simulate minute by minute.
    brute: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); let g = l.slice(1, R + 1).map(nums);
      for (let minute = 0; ; minute++) {
        if (!g.some((row) => row.includes(1))) return String(minute);
        const nxt = g.map((row) => [...row]); let changed = false;
        for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (g[i][j] === 1 && [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].some(([a, b]) => g[a] && g[a][b] === 2)) { nxt[i][j] = 2; changed = true; }
        if (!changed) return '-1';
        g = nxt;
      }
    },
    randomInput: () => { const R = rand(1, 4), C = rand(1, 4); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => rand(0, 2)).join(' ')).join('\n')}`; },
  }),
  problem({
    title: 'Knight moves',
    topic: 'Graphs', companyTier: 'B', companyTags: MID,
    statement: 'On an N × N chessboard, print the minimum number of moves a knight needs to go from (r1, c1) to (r2, c2). Rows and columns are numbered 1 to N.',
    inputFormat: 'First line: N. Second line: r1 c1 r2 c2.',
    outputFormat: 'One integer (or -1 if unreachable).',
    constraints: '1 ≤ N ≤ 1000',
    tests: [
      { input: '8\n1 1 8 8', expectedOutput: '6' },
      { input: '8\n4 5 4 5', expectedOutput: '0' },
      { input: '3\n1 1 2 2', expectedOutput: '-1' },
      { input: '6\n4 5 1 1', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Each square is a node and each of the 8 knight jumps is an edge, all of equal cost, so BFS from the start square gives the minimum moves. Stop when the target is dequeued. O(N²). On tiny boards some squares are unreachable: from a corner of a 3 × 3 board, the knight can never reach the centre.',
    solve: (input) => {
      const l = lines(input); const N = Number(l[0]); const [r1, c1, r2, c2] = nums(l[1]); const J = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
      const d = Array.from({ length: N + 1 }, () => new Array(N + 1).fill(-1)); d[r1][c1] = 0; const q = [[r1, c1]];
      for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; if (x === r2 && y === c2) break; for (const [a, b] of J) { const u = x + a, v = y + b; if (u >= 1 && v >= 1 && u <= N && v <= N && d[u][v] < 0) { d[u][v] = d[x][y] + 1; q.push([u, v]); } } }
      return String(d[r2][c2]);
    },
    // Relax every square from its knight-neighbours until nothing changes.
    brute: (input) => {
      const l = lines(input); const N = Number(l[0]); const [r1, c1, r2, c2] = nums(l[1]); const J = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
      const d = Array.from({ length: N + 1 }, () => new Array(N + 1).fill(Infinity)); d[r1][c1] = 0; let ch = true;
      while (ch) { ch = false; for (let x = 1; x <= N; x++) for (let y = 1; y <= N; y++) for (const [a, b] of J) { const u = x + a, v = y + b; if (u >= 1 && v >= 1 && u <= N && v <= N && d[u][v] + 1 < d[x][y]) { d[x][y] = d[u][v] + 1; ch = true; } } }
      return String(d[r2][c2] === Infinity ? -1 : d[r2][c2]);
    },
    randomInput: () => { const N = rand(1, 6); return `${N}\n${rand(1, N)} ${rand(1, N)} ${rand(1, N)} ${rand(1, N)}`; },
  }),
  problem({
    title: 'Flood fill',
    topic: 'Graphs', companyTier: 'A', companyTags: SERVICE,
    statement: 'An image is a grid of colour numbers. Starting from cell (r, c), change the colour of that cell and every cell connected to it (up, down, left, right) with the same original colour to the new colour. Print the resulting image.',
    inputFormat: 'First line: rows and columns. Next lines: the grid. Last line: r, c (0-based) and the new colour.',
    outputFormat: 'The new grid, one row per line.',
    constraints: '1 ≤ rows, columns ≤ 50, 0 ≤ colour ≤ 9',
    tests: [
      { input: '3 3\n1 1 1\n1 1 0\n1 0 1\n1 1 2', expectedOutput: '2 2 2\n2 2 0\n2 0 1' },
      { input: '2 2\n0 0\n0 0\n0 0 0', expectedOutput: '0 0\n0 0' },
      { input: '1 3\n5 6 5\n0 0 9', expectedOutput: '9 6 5' },
      { input: '2 3\n1 2 1\n1 1 1\n0 1 3', expectedOutput: '1 3 1\n1 1 1' },
    ],
    exampleCount: 1,
    explanation: 'Remember the starting cell\'s original colour, then BFS or DFS from it, recolouring every connected cell with that colour. Special case: if the new colour equals the original, change nothing; a naive recursive fill would otherwise loop forever, because recoloured cells still match. O(rows × columns).',
    solve: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums); const [r, c, nc] = nums(l[R + 1]); const oc = g[r][c];
      if (oc !== nc) { g[r][c] = nc; const q = [[r, c]]; for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === oc) { g[a][b] = nc; q.push([a, b]); } } }
      return g.map((row) => row.join(' ')).join('\n');
    },
    brute: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums); const [r, c, nc] = nums(l[R + 1]); const oc = g[r][c];
      const seen = g.map((row) => row.map(() => false));
      const go = (x, y) => { if (x < 0 || y < 0 || x >= R || y >= C || seen[x][y] || g[x][y] !== oc) return; seen[x][y] = true; go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); };
      go(r, c); return g.map((row, i) => row.map((v, j) => (seen[i][j] ? nc : v)).join(' ')).join('\n');
    },
    randomInput: () => { const R = rand(1, 4), C = rand(1, 4); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => rand(0, 2)).join(' ')).join('\n')}\n${rand(0, R - 1)} ${rand(0, C - 1)} ${rand(0, 3)}`; },
  }),
];

module.exports = [...slidingWindow, ...trees, ...graphs];
