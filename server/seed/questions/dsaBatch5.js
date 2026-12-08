// DSA core batch 5: advanced dynamic programming, harder graph problems
// (shortest paths, topological order, union-find, bridges) and design
// problems. 25 problems, mostly Tier C/D: the level of product-company
// online assessments and interviews.
//
// Design problems are given as a list of operations on stdin, one per line,
// so they can be judged like every other problem.

const { problem, lines, nums, rand, randArray, randWord, Heap, SERVICE, MID, PRODUCT } = require('./dsaHelpers');

const MIDP = [...MID, ...PRODUCT];
const MOD = 1000000007;

const isPal = (s) => s === [...s].reverse().join('');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pairsText = (ps) => ps.map((p) => p.join(' ')).join('\n');

// ---------------------------------------------------------------- graph helpers
const WGRAPH_INPUT = 'First line: n (nodes, numbered 1 to n) and m (edges). Next m lines: u, v and the weight w.';
function readW(l, from, m) { return Array.from({ length: m }, (_, i) => nums(l[from + i])); }
function randWEdges(n, m, maxW = 9) { const e = []; for (let i = 0; i < m && n > 1; i++) { const u = rand(1, n); let v = rand(1, n); while (v === u) v = rand(1, n); e.push([u, v, rand(1, maxW)]); } return e; }
function randSimpleEdges(n, m) {
  const seen = new Set(); const e = [];
  for (let t = 0; e.length < m && t < 200; t++) { const u = rand(1, n), v = rand(1, n); if (u === v) continue; const k = `${Math.min(u, v)}-${Math.max(u, v)}`; if (seen.has(k)) continue; seen.add(k); e.push([u, v]); }
  return e;
}
function components(n, edges) {
  const adj = Array.from({ length: n + 1 }, () => []); for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const seen = new Array(n + 1).fill(false); let c = 0;
  for (let s = 1; s <= n; s++) { if (seen[s]) continue; c++; seen[s] = true; const st = [s]; while (st.length) { const u = st.pop(); for (const v of adj[u]) if (!seen[v]) { seen[v] = true; st.push(v); } } }
  return c;
}
function makeDsu(n) {
  const p = Array.from({ length: n + 1 }, (_, i) => i), size = new Array(n + 1).fill(1);
  const find = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
  const union = (a, b) => { a = find(a); b = find(b); if (a === b) return false; if (size[a] < size[b]) [a, b] = [b, a]; p[b] = a; size[a] += size[b]; return true; };
  return { find, union };
}

// ============================ Advanced DP (10) ============================
const advancedDp = [
  problem({
    title: 'Longest palindromic subsequence',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'Print the length of the longest subsequence of the string that reads the same forwards and backwards. A subsequence keeps the order but may skip characters.',
    inputFormat: 'One line: the string.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 1000, lowercase letters',
    tests: [
      { input: 'bbbab', expectedOutput: '4' },
      { input: 'cbbd', expectedOutput: '2' },
      { input: 'a', expectedOutput: '1' },
      { input: 'abcba', expectedOutput: '5' },
    ],
    exampleCount: 2,
    explanation: 'Let L[i][j] be the answer for s[i..j]. If s[i] = s[j], both ends can be kept: L[i][j] = L[i+1][j−1] + 2. Otherwise drop one end: max(L[i+1][j], L[i][j−1]). Fill by increasing length. O(n²). Equivalent trick: it is the LCS of the string and its reverse.',
    solve: (input) => {
      const s = lines(input)[0]; const n = s.length; const L = Array.from({ length: n }, () => new Array(n).fill(0));
      for (let i = n - 1; i >= 0; i--) { L[i][i] = 1; for (let j = i + 1; j < n; j++) L[i][j] = s[i] === s[j] ? (j - i === 1 ? 2 : L[i + 1][j - 1] + 2) : Math.max(L[i + 1][j], L[i][j - 1]); }
      return String(L[0][n - 1]);
    },
    brute: (input) => {
      const s = lines(input)[0]; let best = 0;
      for (let m = 1; m < 1 << s.length; m++) { const t = [...s].filter((_, i) => (m >> i) & 1).join(''); if (t.length > best && isPal(t)) best = t.length; }
      return String(best);
    },
    randomInput: () => randWord(rand(1, 10), 'abc'),
  }),
  problem({
    title: 'Longest palindromic substring',
    topic: 'Dynamic Programming', companyTier: 'B', companyTags: MIDP,
    statement: 'Print the longest substring (contiguous) that is a palindrome. If several have the same maximum length, print the one that starts first.',
    inputFormat: 'One line: the string.',
    outputFormat: 'The substring.',
    constraints: '1 ≤ length ≤ 1000, lowercase letters',
    tests: [
      { input: 'babad', expectedOutput: 'bab' },
      { input: 'cbbd', expectedOutput: 'bb' },
      { input: 'a', expectedOutput: 'a' },
      { input: 'forgeeksskeegfor', expectedOutput: 'geeksskeeg' },
      { input: 'abc', expectedOutput: 'a' },
    ],
    exampleCount: 2,
    explanation: 'Every palindrome has a centre: a character (odd length) or the gap between two characters (even length). For each of the 2n − 1 centres, expand outwards while both ends match, and keep the longest. O(n²) time, O(1) memory. Checking every substring separately is O(n³). Forgetting the even-length centres misses answers like "bb".',
    solve: (input) => {
      const s = lines(input)[0]; let bs = 0, bl = 1;
      for (let c = 0; c < s.length; c++) for (const [a0, b0] of [[c, c], [c, c + 1]]) {
        let a = a0, b = b0; while (a >= 0 && b < s.length && s[a] === s[b]) { a--; b++; }
        if (b - a - 1 > bl) { bl = b - a - 1; bs = a + 1; }
      }
      return s.slice(bs, bs + bl);
    },
    brute: (input) => { const s = lines(input)[0]; for (let len = s.length; len > 0; len--) for (let i = 0; i + len <= s.length; i++) if (isPal(s.slice(i, i + len))) return s.slice(i, i + len); return ''; },
    randomInput: () => randWord(rand(1, 10), 'abc'),
  }),
  problem({
    title: 'Matrix chain multiplication',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Multiplying a p × q matrix by a q × r matrix costs p × q × r scalar multiplications. Given a chain of n matrices, where matrix i is d[i−1] × d[i], print the minimum cost to multiply the whole chain (you choose where the brackets go; the order of the matrices stays the same).',
    inputFormat: 'First line: n. Second line: n + 1 dimensions d[0] … d[n].',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 200, 1 ≤ d[i] ≤ 100',
    tests: [
      { input: '4\n40 20 30 10 30', expectedOutput: '26000' },
      { input: '1\n5 10', expectedOutput: '0' },
      { input: '2\n10 20 30', expectedOutput: '6000' },
      { input: '3\n1 2 3 4', expectedOutput: '18' },
    ],
    exampleCount: 1,
    explanation: 'Interval DP. Let C[i][j] be the cheapest way to multiply matrices i to j. Try every split point k: multiply i..k and k+1..j separately, then combine them at a cost of d[i−1] × d[k] × d[j]. Take the minimum, filling by increasing chain length. O(n³). The number of bracketings grows exponentially (Catalan numbers), so trying them all is hopeless beyond tiny n.',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const d = nums(l[1]); const C = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
      for (let len = 2; len <= n; len++) for (let i = 1; i + len - 1 <= n; i++) { const j = i + len - 1; C[i][j] = Infinity; for (let k = i; k < j; k++) C[i][j] = Math.min(C[i][j], C[i][k] + C[k + 1][j] + d[i - 1] * d[k] * d[j]); }
      return String(C[1][n]);
    },
    // Every bracketing, by plain recursion (no saved results).
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const d = nums(l[1]);
      const go = (i, j) => { if (i === j) return 0; let m = Infinity; for (let k = i; k < j; k++) m = Math.min(m, go(i, k) + go(k + 1, j) + d[i - 1] * d[k] * d[j]); return m; };
      return String(go(1, n));
    },
    randomInput: () => { const n = rand(1, 6); return `${n}\n${randArray(n + 1, 1, 9).join(' ')}`; },
  }),
  problem({
    title: 'Burst balloons',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Balloons in a row carry numbers. Bursting a balloon earns left × own × right, where left and right are the nearest balloons still unburst on each side (use 1 past either end). Burst all balloons in the order that earns the most and print that total.',
    inputFormat: 'First line: n. Second line: the n numbers.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 300, 0 ≤ value ≤ 100',
    tests: [
      { input: '4\n3 1 5 8', expectedOutput: '167' },
      { input: '2\n1 5', expectedOutput: '10' },
      { input: '1\n7', expectedOutput: '7' },
      { input: '3\n0 2 0', expectedOutput: '2' },
    ],
    exampleCount: 1,
    explanation: 'Thinking about which balloon to burst first fails, because the neighbours keep changing. Think instead about which balloon in a range is burst last: its neighbours at that moment are exactly the range boundaries. So best(l, r) = max over k of best(l, k) + best(k, r) + v[l] × v[k] × v[r], with a 1 padded at both ends. O(n³).',
    solve: (input) => {
      const v = [1, ...nums(lines(input)[1]), 1]; const n = v.length; const B = Array.from({ length: n }, () => new Array(n).fill(0));
      for (let len = 2; len < n; len++) for (let l = 0; l + len < n; l++) { const r = l + len; for (let k = l + 1; k < r; k++) B[l][r] = Math.max(B[l][r], B[l][k] + B[k][r] + v[l] * v[k] * v[r]); }
      return String(B[0][n - 1]);
    },
    // Every bursting order.
    brute: (input) => {
      const go = (a) => { if (!a.length) return 0; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, (a[i - 1] ?? 1) * a[i] * (a[i + 1] ?? 1) + go([...a.slice(0, i), ...a.slice(i + 1)])); return m; };
      return String(go(nums(lines(input)[1])));
    },
    randomInput: () => { const n = rand(1, 6); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
  problem({
    title: 'Egg drop',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'A building has n floors. There is some floor f (0 ≤ f ≤ n) such that an egg dropped from any floor above f breaks and from f or below survives. You have k identical eggs; a broken egg cannot be reused. Print the minimum number of drops that is enough to find f for certain, in the worst case.',
    inputFormat: 'One line: k and n.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ k ≤ 100, 1 ≤ n ≤ 10^4',
    tests: [
      { input: '1 2', expectedOutput: '2' },
      { input: '2 6', expectedOutput: '3' },
      { input: '2 100', expectedOutput: '14' },
      { input: '3 14', expectedOutput: '4' },
      { input: '1 1', expectedOutput: '1' },
    ],
    exampleCount: 3,
    explanation: 'Flip the question: with m drops and k eggs, how many floors can be fully checked? Drop once: if it breaks, m − 1 drops and k − 1 eggs cover the floors below; if not, m − 1 drops and k eggs cover the floors above. So F(m, k) = F(m−1, k−1) + F(m−1, k) + 1. Increase m until F(m, k) ≥ n. O(k × answer). The direct DP over (eggs, floors, drop floor) is O(k × n²) and too slow for n = 10^4.',
    solve: (input) => {
      const [k, n] = nums(lines(input)[0]); const F = new Array(k + 1).fill(0); let m = 0;
      while (F[k] < n) { m++; for (let j = k; j >= 1; j--) F[j] = F[j] + F[j - 1] + 1; }
      return String(m);
    },
    // Straight from the definition: try every floor for the next drop.
    brute: (input) => {
      const [k, n] = nums(lines(input)[0]); const memo = new Map();
      const T = (e, f) => {
        if (f === 0) return 0; if (e === 1) return f; const key = e * 100000 + f; if (memo.has(key)) return memo.get(key);
        let best = Infinity; for (let x = 1; x <= f; x++) best = Math.min(best, 1 + Math.max(T(e - 1, x - 1), T(e, f - x)));
        memo.set(key, best); return best;
      };
      return String(T(k, n));
    },
    randomInput: () => `${rand(1, 3)} ${rand(1, 30)}`,
  }),
  problem({
    title: 'Largest square of ones',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'In a grid of 0s and 1s, print the area of the largest square made entirely of 1s.',
    inputFormat: 'First line: rows and columns. Next lines: the grid.',
    outputFormat: 'One integer (the area).',
    constraints: '1 ≤ rows, columns ≤ 300',
    tests: [
      { input: '4 5\n1 0 1 0 0\n1 0 1 1 1\n1 1 1 1 1\n1 0 0 1 0', expectedOutput: '4' },
      { input: '1 1\n0', expectedOutput: '0' },
      { input: '2 2\n1 1\n1 1', expectedOutput: '4' },
      { input: '3 3\n1 1 1\n1 1 1\n1 1 0', expectedOutput: '4' },
    ],
    exampleCount: 1,
    explanation: 'Let S[i][j] be the side of the largest all-1 square whose bottom-right corner is (i, j). If the cell is 1, S[i][j] = 1 + min(S above, S left, S diagonal up-left): the square can only grow as far as its smallest neighbouring square allows. The answer is the largest S, squared. O(rows × columns).',
    solve: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums); const S = Array.from({ length: R }, () => new Array(C).fill(0)); let best = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (g[i][j]) { S[i][j] = i && j ? 1 + Math.min(S[i - 1][j], S[i][j - 1], S[i - 1][j - 1]) : 1; best = Math.max(best, S[i][j]); }
      return String(best * best);
    },
    brute: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums); let best = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) for (let s = 1; i + s <= R && j + s <= C; s++) {
        let ok = true; for (let a = i; a < i + s && ok; a++) for (let b = j; b < j + s; b++) if (!g[a][b]) { ok = false; break; }
        if (ok) best = Math.max(best, s);
      }
      return String(best * best);
    },
    randomInput: () => { const R = rand(1, 5), C = rand(1, 5); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => (rand(0, 3) ? 1 : 0)).join(' ')).join('\n')}`; },
  }),
  problem({
    title: 'Count a word as a subsequence',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Print the number of different ways to pick characters of s (keeping their order) that spell t, modulo 1 000 000 007. Two ways differ if they use a different set of positions.',
    inputFormat: 'First line: s. Second line: t.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length of s, t ≤ 1000, lowercase letters',
    tests: [
      { input: 'rabbbit\nrabbit', expectedOutput: '3' },
      { input: 'babgbag\nbag', expectedOutput: '5' },
      { input: 'a\nb', expectedOutput: '0' },
      { input: 'aaa\na', expectedOutput: '3' },
    ],
    exampleCount: 2,
    explanation: 'Let W[j] be the number of ways to spell the first j letters of t using the part of s read so far; W[0] = 1. For each character of s, go through j from high to low and, where s[i] = t[j−1], add W[j−1] to W[j] (this character can finish one more letter of t). Going high to low uses each character of s at most once per way. O(|s| × |t|).',
    solve: (input) => {
      const [s, t] = lines(input); const W = new Array(t.length + 1).fill(0); W[0] = 1;
      for (const c of s) for (let j = t.length; j >= 1; j--) if (c === t[j - 1]) W[j] = (W[j] + W[j - 1]) % MOD;
      return String(W[t.length]);
    },
    brute: (input) => {
      const [s, t] = lines(input); let c = 0;
      for (let m = 0; m < 1 << s.length; m++) if ([...s].filter((_, i) => (m >> i) & 1).join('') === t) c++;
      return String(c);
    },
    randomInput: () => `${randWord(rand(1, 10), 'ab')}\n${randWord(rand(1, 3), 'ab')}`,
  }),
  problem({
    title: 'Wildcard matching',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'A pattern may contain "?" (matches exactly one character) and "*" (matches any sequence of characters, including none). Print YES if the pattern matches the whole string, otherwise NO.',
    inputFormat: 'First line: the string (lowercase letters). Second line: the pattern.',
    outputFormat: 'YES or NO.',
    constraints: '1 ≤ lengths ≤ 2000',
    tests: [
      { input: 'aa\na', expectedOutput: 'NO' },
      { input: 'aa\n*', expectedOutput: 'YES' },
      { input: 'cb\n?a', expectedOutput: 'NO' },
      { input: 'adceb\n*a*b', expectedOutput: 'YES' },
      { input: 'acdcb\na*c?b', expectedOutput: 'NO' },
    ],
    exampleCount: 3,
    explanation: 'Let M[i][j] say whether the first i characters of the string match the first j of the pattern. A letter or "?" must match one character: M[i][j] = M[i−1][j−1] when they fit. A "*" either matches nothing (M[i][j−1]) or eats one more character and stays (M[i−1][j]). M[0][j] is true only while the pattern so far is all stars. O(n × m). Plain backtracking on "*" can take exponential time.',
    solve: (input) => {
      const [s, p] = lines(input); let prev = new Array(p.length + 1).fill(false); prev[0] = true;
      for (let j = 1; j <= p.length; j++) prev[j] = prev[j - 1] && p[j - 1] === '*';
      for (let i = 1; i <= s.length; i++) {
        const cur = [false];
        for (let j = 1; j <= p.length; j++) cur[j] = p[j - 1] === '*' ? cur[j - 1] || prev[j] : prev[j - 1] && (p[j - 1] === '?' || p[j - 1] === s[i - 1]);
        prev = cur;
      }
      return prev[p.length] ? 'YES' : 'NO';
    },
    // Translate to a JavaScript regular expression.
    brute: (input) => { const [s, p] = lines(input); const re = new RegExp(`^${[...p].map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c)).join('')}$`); return re.test(s) ? 'YES' : 'NO'; },
    randomInput: () => `${randWord(rand(1, 6), 'ab')}\n${randWord(rand(1, 5), 'ab?*')}`,
  }),
  problem({
    title: 'Fewest cuts into palindromes',
    topic: 'Dynamic Programming', companyTier: 'D', companyTags: PRODUCT,
    statement: 'Cut the string into pieces so that every piece is a palindrome. Print the minimum number of cuts needed.',
    inputFormat: 'One line: the string.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ length ≤ 2000, lowercase letters',
    tests: [
      { input: 'aab', expectedOutput: '1' },
      { input: 'a', expectedOutput: '0' },
      { input: 'ab', expectedOutput: '1' },
      { input: 'abccbc', expectedOutput: '2' },
    ],
    exampleCount: 2,
    explanation: 'First build a table P[i][j] telling whether s[i..j] is a palindrome (s[i] = s[j] and the inside is one). Then let cut[j] be the fewest cuts for the prefix ending at j: 0 if the whole prefix is a palindrome, otherwise min over i of cut[i−1] + 1 where s[i..j] is a palindrome. O(n²). Greedily taking the longest palindrome first is wrong.',
    solve: (input) => {
      const s = lines(input)[0]; const n = s.length; const P = Array.from({ length: n }, () => new Array(n).fill(false)); const cut = new Array(n).fill(0);
      for (let j = 0; j < n; j++) {
        cut[j] = j;
        for (let i = 0; i <= j; i++) if (s[i] === s[j] && (j - i < 2 || P[i + 1][j - 1])) { P[i][j] = true; cut[j] = i === 0 ? 0 : Math.min(cut[j], cut[i - 1] + 1); }
      }
      return String(cut[n - 1]);
    },
    brute: (input) => {
      const s = lines(input)[0];
      const go = (i) => { if (isPal(s.slice(i))) return 0; let m = Infinity; for (let j = i + 1; j < s.length; j++) if (isPal(s.slice(i, j))) m = Math.min(m, 1 + go(j)); return m; };
      return String(go(0));
    },
    randomInput: () => randWord(rand(1, 9), 'abc'),
  }),
  problem({
    title: 'Stock trading with a cooldown',
    topic: 'Dynamic Programming', companyTier: 'C', companyTags: MIDP,
    statement: 'You know a share\'s price for each of n days. You may buy and sell as many times as you like, holding at most one share at a time. After selling, you must wait one full day before buying again. Print the maximum profit.',
    inputFormat: 'First line: n. Second line: the n prices.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ price ≤ 10^4',
    tests: [
      { input: '5\n1 2 3 0 2', expectedOutput: '3' },
      { input: '1\n1', expectedOutput: '0' },
      { input: '3\n3 2 1', expectedOutput: '0' },
      { input: '4\n1 4 2 7', expectedOutput: '6' },
    ],
    exampleCount: 1,
    explanation: 'Track three states at the end of each day: holding a share, just sold today, or resting (not holding, free to buy). hold = max(hold, rest − price); sold = old hold + price; rest = max(rest, old sold). Selling moves you to "sold", which must pass through a day of "rest" before buying, which enforces the cooldown. O(n). In the last example, taking 1→4 blocks buying at 2, and the single trade 1→7 is better.',
    solve: (input) => {
      let hold = -Infinity, sold = 0, rest = 0;
      for (const p of nums(lines(input)[1])) [hold, sold, rest] = [Math.max(hold, rest - p), hold + p, Math.max(rest, sold)];
      return String(Math.max(sold, rest));
    },
    // Try every action on every day.
    brute: (input) => {
      const a = nums(lines(input)[1]);
      const go = (i, holding, cool) => {
        if (i === a.length) return 0; let best = go(i + 1, holding, false);
        if (holding) best = Math.max(best, a[i] + go(i + 1, false, true)); else if (!cool) best = Math.max(best, -a[i] + go(i + 1, true, false));
        return best;
      };
      return String(go(0, false, false));
    },
    randomInput: () => { const n = rand(1, 9); return `${n}\n${randArray(n, 0, 9).join(' ')}`; },
  }),
];

// ============================ Graphs (9) ============================
function bellman(n, edges, src, directed) {
  const d = new Array(n + 1).fill(Infinity); d[src] = 0;
  for (let k = 0; k < n; k++) for (const [u, v, w] of edges) { if (d[u] + w < d[v]) d[v] = d[u] + w; if (!directed && d[v] + w < d[u]) d[u] = d[v] + w; }
  return d;
}
const graphs = [
  problem({
    title: 'Shortest distances from the depot',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'A delivery depot is at node 1 of an undirected road network with positive road lengths. Print the shortest distance from node 1 to every node, or -1 for nodes that cannot be reached.',
    inputFormat: WGRAPH_INPUT,
    outputFormat: 'n space-separated distances, for nodes 1 to n.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5, 1 ≤ w ≤ 10^4',
    tests: [
      { input: '5 6\n1 2 2\n1 3 4\n2 3 1\n2 4 7\n3 5 3\n4 5 1', expectedOutput: '0 2 3 7 6' },
      { input: '1 0', expectedOutput: '0' },
      { input: '3 1\n1 2 5', expectedOutput: '0 5 -1' },
      { input: '2 2\n1 2 10\n1 2 3', expectedOutput: '0 3' },
    ],
    exampleCount: 1,
    explanation: 'Dijkstra\'s algorithm: keep a min-heap of (distance, node). Pop the closest unfinished node; its distance is now final, because every other route would be at least as long (weights are positive). Relax its roads, pushing any improved distance. Skip stale heap entries. O((n + m) log n). Plain BFS is wrong once roads have different lengths, as node 3 shows (direct road 4, via node 2 only 3).',
    solve: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const adj = Array.from({ length: n + 1 }, () => []);
      for (const [u, v, w] of readW(l, 1, m)) { adj[u].push([v, w]); adj[v].push([u, w]); }
      const d = new Array(n + 1).fill(Infinity); d[1] = 0; const h = new Heap((a, b) => a[0] < b[0]); h.push([0, 1]);
      while (h.size) { const [du, u] = h.pop(); if (du > d[u]) continue; for (const [v, w] of adj[u]) if (du + w < d[v]) { d[v] = du + w; h.push([d[v], v]); } }
      return d.slice(1).map((x) => (x === Infinity ? -1 : x)).join(' ');
    },
    brute: (input) => { const l = lines(input); const [n, m] = nums(l[0]); return bellman(n, readW(l, 1, m), 1, false).slice(1).map((x) => (x === Infinity ? -1 : x)).join(' '); },
    randomInput: () => { const n = rand(1, 7); const e = randWEdges(n, rand(0, n + 3)); return `${n} ${e.length}${e.map((x) => `\n${x.join(' ')}`).join('')}`; },
  }),
  problem({
    title: 'Cheapest flight with limited stops',
    topic: 'Graphs', companyTier: 'D', companyTags: PRODUCT,
    statement: 'There are n cities and m one-way flights, each with a price. Print the cheapest price to fly from src to dst using at most k stops in between (so at most k + 1 flights), or -1 if it is impossible.',
    inputFormat: 'First line: n and m. Next m lines: from, to and price. Last line: src, dst and k.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 100, 0 ≤ m ≤ n × (n − 1), 1 ≤ price ≤ 10^4, 0 ≤ k < n',
    tests: [
      { input: '4 5\n1 2 100\n2 3 100\n3 4 100\n2 4 600\n3 1 100\n1 4 1', expectedOutput: '700' },
      { input: '3 3\n1 2 100\n2 3 100\n1 3 500\n1 3 1', expectedOutput: '200' },
      { input: '3 3\n1 2 100\n2 3 100\n1 3 500\n1 3 0', expectedOutput: '500' },
      { input: '2 0\n1 2 0', expectedOutput: '-1' },
    ],
    exampleCount: 2,
    explanation: 'Plain Dijkstra fails, because it keeps only the cheapest route to each city, while a pricier route with fewer flights may be the one that fits the limit (the first example: 1→2→3→4 costs 300 but needs 2 stops). Use Bellman-Ford for exactly k + 1 rounds: round r finds the cheapest prices using at most r flights. Relax from a copy of the previous round so one round never chains two flights. O(k × m).',
    solve: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const e = readW(l, 1, m); const [src, dst, k] = nums(l[m + 1]);
      let d = new Array(n + 1).fill(Infinity); d[src] = 0;
      for (let r = 0; r <= k; r++) { const nd = [...d]; for (const [u, v, w] of e) if (d[u] + w < nd[v]) nd[v] = d[u] + w; d = nd; }
      return String(d[dst] === Infinity ? -1 : d[dst]);
    },
    // Every route of at most k + 1 flights.
    brute: (input) => {
      const l = lines(input); const [, m] = nums(l[0]); const e = readW(l, 1, m); const [src, dst, k] = nums(l[m + 1]); let best = Infinity;
      const go = (u, used, cost) => { if (u === dst) best = Math.min(best, cost); if (used === k + 1) return; for (const [a, b, w] of e) if (a === u) go(b, used + 1, cost + w); };
      go(src, 0, 0); return String(best === Infinity ? -1 : best);
    },
    randomInput: () => { const n = rand(2, 5); const e = randWEdges(n, rand(0, 7)); return `${n} ${e.length}${e.map((x) => `\n${x.join(' ')}`).join('')}\n${rand(1, n)} ${rand(1, n)} ${rand(0, 2)}`; },
  }),
  problem({
    title: 'Fewest walls to break',
    topic: 'Graphs', companyTier: 'D', companyTags: PRODUCT,
    statement: 'A grid has open cells (0) and walls (1). You move up, down, left or right from the top-left cell to the bottom-right cell. Walking into an open cell is free; walking into a wall means breaking it, which costs 1. The start and end cells count too. Print the minimum number of walls to break.',
    inputFormat: 'First line: rows and columns. Next lines: the grid.',
    outputFormat: 'One integer.',
    constraints: '1 ≤ rows, columns ≤ 1000',
    tests: [
      { input: '3 3\n0 1 0\n1 1 0\n0 1 0', expectedOutput: '1' },
      { input: '1 1\n1', expectedOutput: '1' },
      { input: '3 3\n0 1 0\n1 1 1\n0 1 0', expectedOutput: '2' },
      { input: '2 3\n0 0 0\n1 1 0', expectedOutput: '0' },
    ],
    exampleCount: 1,
    explanation: 'This is a shortest path where every step costs 0 or 1. "0-1 BFS" handles it with a deque: a step into an open cell goes to the front (same cost), a step into a wall goes to the back (cost + 1). Each cell is settled in O(1), so the total is O(rows × columns), faster than Dijkstra\'s O(V log V). Plain BFS counts steps instead of walls and gives the wrong answer.',
    solve: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums);
      const d = Array.from({ length: R }, () => new Array(C).fill(Infinity)); d[0][0] = g[0][0];
      // Deque as an array with a head index: front pushes go below head.
      const buf = new Array(2 * R * C * 4 + 8); let head = R * C * 4 + 4, tail = head; buf[tail++] = [0, 0];
      while (head < tail) {
        const [x, y] = buf[head++];
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (a < 0 || b < 0 || a >= R || b >= C) continue; const nd = d[x][y] + g[a][b];
          if (nd < d[a][b]) { d[a][b] = nd; if (g[a][b]) buf[tail++] = [a, b]; else buf[--head] = [a, b]; }
        }
      }
      return String(d[R - 1][C - 1]);
    },
    // Keep relaxing every cell until nothing improves.
    brute: (input) => {
      const l = lines(input); const [R, C] = nums(l[0]); const g = l.slice(1, R + 1).map(nums);
      const d = Array.from({ length: R }, () => new Array(C).fill(Infinity)); d[0][0] = g[0][0]; let ch = true;
      while (ch) { ch = false; for (let x = 0; x < R; x++) for (let y = 0; y < C; y++) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < R && b < C && d[a][b] + g[x][y] < d[x][y]) { d[x][y] = d[a][b] + g[x][y]; ch = true; } }
      return String(d[R - 1][C - 1]);
    },
    randomInput: () => { const R = rand(1, 5), C = rand(1, 5); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => rand(0, 1)).join(' ')).join('\n')}`; },
  }),
  problem({
    title: 'Distance queries between cities',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'A one-way road network has n cities. Answer q queries: the length of the shortest route from u to v, or -1 if there is none.',
    inputFormat: 'First line: n and m. Next m lines: u, v and length (one-way u → v). Then q, then q lines with u and v.',
    outputFormat: 'q lines, one answer each.',
    constraints: '1 ≤ n ≤ 400, 0 ≤ m ≤ n², 1 ≤ length ≤ 10^4, 1 ≤ q ≤ 10^5',
    tests: [
      { input: '4 4\n1 2 3\n2 3 4\n1 3 10\n3 4 1\n3\n1 3\n1 4\n4 1', expectedOutput: '7\n8\n-1' },
      { input: '1 0\n1\n1 1', expectedOutput: '0' },
      { input: '3 2\n1 2 5\n2 1 1\n2\n2 1\n1 3', expectedOutput: '1\n-1' },
      { input: '3 3\n1 2 1\n2 3 1\n1 3 1\n1\n1 3', expectedOutput: '1' },
    ],
    exampleCount: 1,
    explanation: 'With many queries on a small graph, compute all pairs once using Floyd–Warshall: for every middle city k, and every pair (i, j), check whether going through k is shorter, i.e. d[i][j] = min(d[i][j], d[i][k] + d[k][j]). The loop over k must be the outermost. O(n³) once, then O(1) per query. Running Dijkstra for each query would repeat work.',
    solve: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j ? 0 : Infinity)));
      for (const [u, v, w] of readW(l, 1, m)) d[u][v] = Math.min(d[u][v], w);
      for (let k = 1; k <= n; k++) for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
      const q = Number(l[m + 1]); return readW(l, m + 2, q).map(([u, v]) => (d[u][v] === Infinity ? -1 : d[u][v])).join('\n');
    },
    brute: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const e = readW(l, 1, m); const q = Number(l[m + 1]);
      return readW(l, m + 2, q).map(([u, v]) => { const d = bellman(n, e, u, true)[v]; return d === Infinity ? -1 : d; }).join('\n');
    },
    randomInput: () => { const n = rand(1, 6); const e = randWEdges(n, rand(0, 9)); const q = rand(1, 4); return `${n} ${e.length}${e.map((x) => `\n${x.join(' ')}`).join('')}\n${q}\n${Array.from({ length: q }, () => `${rand(1, n)} ${rand(1, n)}`).join('\n')}`; },
  }),
  problem({
    title: 'Alien dictionary',
    topic: 'Graphs', companyTier: 'D', companyTags: PRODUCT,
    statement: 'An alien language uses lowercase English letters in an unknown order. You are given its words, already sorted in that alien order. Print an order of all letters that appear in the words that is consistent with the sorting. If several orders work, print the one that is smallest in normal alphabetical comparison. Print -1 if no order works.',
    inputFormat: 'First line: n. Next n lines: the words, in alien sorted order.',
    outputFormat: 'The letters as one string, or -1.',
    constraints: '1 ≤ n ≤ 1000, 1 ≤ word length ≤ 100',
    tests: [
      { input: '5\nwrt\nwrf\ner\nett\nrftt', expectedOutput: 'wertf' },
      { input: '2\nz\nx', expectedOutput: 'zx' },
      { input: '3\nz\nx\nz', expectedOutput: '-1' },
      { input: '2\nabc\nab', expectedOutput: '-1' },
      { input: '1\ncab', expectedOutput: 'abc' },
    ],
    exampleCount: 2,
    explanation: 'Compare each pair of neighbouring words: the first position where they differ tells you one letter comes before another (wrt, wrf gives t before f). Nothing else about the order can be learnt. These rules form a directed graph, so the answer is a topological order; taking the alphabetically smallest available letter each time gives the smallest one. Two traps: a cycle in the rules, and a word placed before its own prefix ("abc" before "ab"). Both mean -1.',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const w = l.slice(1, n + 1); const letters = [...new Set(w.join(''))].sort();
      const out = {}; const indeg = {}; letters.forEach((c) => { out[c] = new Set(); indeg[c] = 0; });
      for (let i = 0; i + 1 < n; i++) {
        const a = w[i], b = w[i + 1]; let j = 0; while (j < a.length && j < b.length && a[j] === b[j]) j++;
        if (j === a.length || j === b.length) { if (a.length > b.length) return '-1'; continue; }
        if (!out[a[j]].has(b[j])) { out[a[j]].add(b[j]); indeg[b[j]]++; }
      }
      const ready = letters.filter((c) => !indeg[c]); let res = '';
      while (ready.length) { ready.sort(); const c = ready.shift(); res += c; for (const d of out[c]) if (--indeg[d] === 0) ready.push(d); }
      return res.length === letters.length ? res : '-1';
    },
    // Try letter orders in alphabetical sequence; the first that sorts the list wins.
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const w = l.slice(1, n + 1); const letters = [...new Set(w.join(''))].sort(); let found = null;
      const sorted = (rank) => w.every((a, i) => {
        if (i + 1 === n) return true; const b = w[i + 1];
        for (let j = 0; j < Math.min(a.length, b.length); j++) if (a[j] !== b[j]) return rank[a[j]] < rank[b[j]];
        return a.length <= b.length;
      });
      const go = (ord, rest) => { if (found) return; if (!rest.length) { const rank = {}; ord.forEach((c, i) => { rank[c] = i; }); if (sorted(rank)) found = ord.join(''); return; } rest.forEach((c, i) => go([...ord, c], rest.filter((_, j) => j !== i))); };
      go([], letters); return found || '-1';
    },
    randomInput: () => {
      const n = rand(1, 5); let w = Array.from({ length: n }, () => randWord(rand(1, 3), 'abcd'));
      if (rand(0, 2)) { const order = shuffle(['a', 'b', 'c', 'd']); const rank = {}; order.forEach((c, i) => { rank[c] = i; }); w = w.sort((a, b) => { for (let j = 0; j < Math.min(a.length, b.length); j++) if (a[j] !== b[j]) return rank[a[j]] - rank[b[j]]; return a.length - b.length; }); }
      return `${n}\n${w.join('\n')}`;
    },
  }),
  problem({
    title: 'The extra cable',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'n computers were connected by n − 1 cables as a tree (every pair connected, no loops). Then one extra cable was added between two computers that were not directly connected. Given all n cables, print a cable that can be removed to get a tree again. If there are several, print the one that appears last in the input, exactly as it was given.',
    inputFormat: 'First line: n. Next n lines: the two computers a cable joins.',
    outputFormat: 'One line: the cable to remove.',
    constraints: '3 ≤ n ≤ 10^5',
    tests: [
      { input: '3\n1 2\n1 3\n2 3', expectedOutput: '2 3' },
      { input: '5\n1 2\n2 3\n3 4\n1 4\n1 5', expectedOutput: '1 4' },
      { input: '4\n1 2\n2 3\n3 1\n3 4', expectedOutput: '3 1' },
      { input: '4\n4 1\n1 2\n2 3\n3 4', expectedOutput: '3 4' },
    ],
    exampleCount: 2,
    explanation: 'Add cables one by one with a union-find (disjoint set) structure. A cable whose two ends are already connected closes the loop, so it can be removed; since cables are processed in input order, it is the last cable of the loop. With path compression and union by size, each step is nearly O(1), so the total is about O(n). The alternative of removing each cable and checking connectivity is O(n²).',
    solve: (input) => {
      const l = lines(input); const n = Number(l[0]); const { union } = makeDsu(n);
      for (let i = 1; i <= n; i++) { const [a, b] = nums(l[i]); if (!union(a, b)) return l[i]; }
      return '-1';
    },
    brute: (input) => {
      const l = lines(input); const n = Number(l[0]); const e = l.slice(1, n + 1).map(nums);
      for (let i = n - 1; i >= 0; i--) if (components(n, e.filter((_, j) => j !== i)) === 1) return l[i + 1];
      return '-1';
    },
    randomInput: () => {
      const n = rand(3, 7); const e = []; const has = new Set();
      for (let v = 2; v <= n; v++) { const p = rand(1, v - 1); e.push([p, v]); has.add(`${p}-${v}`); }
      let a, b; do { a = rand(1, n); b = rand(1, n); } while (a === b || has.has(`${Math.min(a, b)}-${Math.max(a, b)}`));
      e.push([a, b]); return `${n}\n${shuffle(e).map((x) => (rand(0, 1) ? x : [x[1], x[0]]).join(' ')).join('\n')}`;
    },
  }),
  problem({
    title: 'Friend groups after each introduction',
    topic: 'Graphs', companyTier: 'B', companyTags: MID,
    statement: 'n students start as strangers, each in their own group. Introductions happen one at a time: when two students are introduced, their whole friend groups merge. After each introduction, print the number of groups.',
    inputFormat: 'First line: n and q. Next q lines: the two students introduced.',
    outputFormat: 'q space-separated integers.',
    constraints: '1 ≤ n, q ≤ 10^5',
    tests: [
      { input: '5 4\n1 2\n3 4\n1 2\n2 3', expectedOutput: '4 3 3 2' },
      { input: '1 1\n1 1', expectedOutput: '1' },
      { input: '3 2\n1 3\n3 2', expectedOutput: '2 1' },
      { input: '4 3\n1 2\n3 4\n2 1', expectedOutput: '3 2 2' },
    ],
    exampleCount: 1,
    explanation: 'Union-find again: start with n groups, and each introduction that joins two different groups lowers the count by one; an introduction inside one group changes nothing. Path compression and union by size make each step almost constant time. Recounting groups with BFS after every introduction would be O(q × (n + q)).',
    solve: (input) => {
      const l = lines(input); const [n, q] = nums(l[0]); const { union } = makeDsu(n); let groups = n; const out = [];
      for (let i = 1; i <= q; i++) { const [a, b] = nums(l[i]); if (union(a, b)) groups--; out.push(groups); }
      return out.join(' ');
    },
    brute: (input) => { const l = lines(input); const [n, q] = nums(l[0]); const e = []; const out = []; for (let i = 1; i <= q; i++) { e.push(nums(l[i])); out.push(components(n, e)); } return out.join(' '); },
    randomInput: () => { const n = rand(1, 7), q = rand(1, 7); return `${n} ${q}\n${Array.from({ length: q }, () => `${rand(1, n)} ${rand(1, n)}`).join('\n')}`; },
  }),
  problem({
    title: 'Cheapest network to connect every office',
    topic: 'Graphs', companyTier: 'C', companyTags: MIDP,
    statement: 'n offices and m possible cables, each with a cost (cables work both ways). Print the minimum total cost of cables that connect all offices, or -1 if that is impossible.',
    inputFormat: WGRAPH_INPUT,
    outputFormat: 'One integer.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5, 1 ≤ w ≤ 10^4',
    tests: [
      { input: '4 5\n1 2 10\n1 3 6\n1 4 5\n2 4 15\n3 4 4', expectedOutput: '19' },
      { input: '1 0', expectedOutput: '0' },
      { input: '3 1\n1 2 5', expectedOutput: '-1' },
      { input: '3 3\n1 2 1\n2 3 1\n1 3 1', expectedOutput: '2' },
    ],
    exampleCount: 1,
    explanation: 'This is a minimum spanning tree. Kruskal\'s algorithm: sort cables by cost and take each one that joins two offices not yet connected (checked with union-find); skip cables that would close a loop. Stop when n − 1 cables are taken; if that never happens, the offices cannot all be connected. O(m log m). Prim\'s algorithm with a heap works too.',
    solve: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const { union } = makeDsu(n); let cost = 0, used = 0;
      for (const [u, v, w] of readW(l, 1, m).sort((a, b) => a[2] - b[2])) if (union(u, v)) { cost += w; used++; }
      return String(used === n - 1 ? cost : -1);
    },
    // Every subset of n − 1 cables that connects all offices.
    brute: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const e = readW(l, 1, m); let best = Infinity;
      if (n === 1) return '0';
      for (let mask = 0; mask < 1 << m; mask++) {
        const pick = e.filter((_, i) => (mask >> i) & 1); if (pick.length !== n - 1) continue;
        if (components(n, pick) === 1) best = Math.min(best, pick.reduce((s, x) => s + x[2], 0));
      }
      return String(best === Infinity ? -1 : best);
    },
    randomInput: () => { const n = rand(1, 5); const e = randWEdges(n, rand(0, 7)); return `${n} ${e.length}${e.map((x) => `\n${x.join(' ')}`).join('')}`; },
  }),
  problem({
    title: 'Critical links in a network',
    topic: 'Graphs', companyTier: 'D', companyTags: PRODUCT,
    statement: 'In an undirected network (no self-loops, no repeated links), a link is critical if removing it disconnects two nodes that were connected before. Print every critical link as "u v" with u < v, sorted, one per line. Print -1 if there are none.',
    inputFormat: 'First line: n and m. Next m lines: u and v.',
    outputFormat: 'The critical links, or -1.',
    constraints: '1 ≤ n ≤ 10^5, 0 ≤ m ≤ 2 × 10^5',
    tests: [
      { input: '5 5\n1 2\n1 3\n2 3\n1 4\n4 5', expectedOutput: '1 4\n4 5' },
      { input: '3 3\n1 2\n2 3\n3 1', expectedOutput: '-1' },
      { input: '2 1\n1 2', expectedOutput: '1 2' },
      { input: '4 2\n4 3\n2 1', expectedOutput: '1 2\n3 4' },
    ],
    exampleCount: 1,
    explanation: 'These are "bridges", found with Tarjan\'s algorithm in one DFS. Record each node\'s discovery time and its low value: the earliest discovery time reachable from its subtree using at most one back edge. A tree edge u → v is a bridge when low[v] > disc[u], meaning nothing below v can climb back to u or above. O(n + m). Removing each link and re-checking connectivity is O(m × (n + m)).',
    solve: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const adj = Array.from({ length: n + 1 }, () => []); const e = [];
      for (let i = 0; i < m; i++) { const [u, v] = nums(l[1 + i]); e.push([u, v]); adj[u].push([v, i]); adj[v].push([u, i]); }
      const disc = new Array(n + 1).fill(0), low = new Array(n + 1).fill(0); let time = 0; const out = [];
      const dfs = (u, viaEdge) => {
        disc[u] = low[u] = ++time;
        for (const [v, id] of adj[u]) {
          if (id === viaEdge) continue;
          if (!disc[v]) { dfs(v, id); low[u] = Math.min(low[u], low[v]); if (low[v] > disc[u]) out.push([Math.min(u, v), Math.max(u, v)]); } else low[u] = Math.min(low[u], disc[v]);
        }
      };
      for (let s = 1; s <= n; s++) if (!disc[s]) dfs(s, -1);
      out.sort((a, b) => a[0] - b[0] || a[1] - b[1]); return out.length ? pairsText(out) : '-1';
    },
    brute: (input) => {
      const l = lines(input); const [n, m] = nums(l[0]); const e = Array.from({ length: m }, (_, i) => nums(l[1 + i])); const base = components(n, e);
      const out = e.filter((_, i) => components(n, e.filter((__, j) => j !== i)) > base).map(([u, v]) => [Math.min(u, v), Math.max(u, v)]);
      out.sort((a, b) => a[0] - b[0] || a[1] - b[1]); return out.length ? pairsText(out) : '-1';
    },
    randomInput: () => { const n = rand(1, 7); const e = randSimpleEdges(n, rand(0, n + 1)); return `${n} ${e.length}${e.map((x) => `\n${x.join(' ')}`).join('')}`; },
  }),
];

// ============================ Design (6) ============================
// Each design problem reads a list of operations and prints the results of
// the operations that return something, one per line.
const OPS_NOTE = 'Operations are processed in order; print the result of each operation that returns a value, one per line.';
const opLines = (input, skip) => lines(input).slice(skip).map((x) => x.split(/\s+/));

const design = [
  problem({
    title: 'Queue built from two stacks',
    topic: 'Design', companyTier: 'A', companyTags: SERVICE,
    statement: `Implement a queue using only two stacks (push and pop at one end). Support "push x", "pop" (remove and print the front, or -1 if empty) and "peek" (print the front without removing it, or -1 if empty). ${OPS_NOTE}`,
    inputFormat: 'First line: q. Next q lines: one operation each.',
    outputFormat: 'One line per pop or peek.',
    constraints: '1 ≤ q ≤ 10^5',
    tests: [
      { input: '5\npush 1\npush 2\npeek\npop\npop', expectedOutput: '1\n1\n2' },
      { input: '2\npop\npeek', expectedOutput: '-1\n-1' },
      { input: '6\npush 5\npop\npush 6\npush 7\npop\npeek', expectedOutput: '5\n6\n7' },
    ],
    exampleCount: 1,
    explanation: 'Push onto an "in" stack. To pop or peek, take from an "out" stack; only when "out" is empty, move everything from "in" to "out", which reverses the order so the oldest item is on top. Each item moves at most once, so every operation is O(1) amortised. Moving items back and forth on every operation would be O(n) each.',
    solve: (input) => {
      const inS = [], outS = [], res = [];
      const fill = () => { if (!outS.length) while (inS.length) outS.push(inS.pop()); };
      for (const [op, x] of opLines(input, 1)) {
        if (op === 'push') inS.push(Number(x));
        else { fill(); if (!outS.length) res.push(-1); else res.push(op === 'pop' ? outS.pop() : outS[outS.length - 1]); }
      }
      return res.join('\n');
    },
    brute: (input) => { const q = [], res = []; for (const [op, x] of opLines(input, 1)) { if (op === 'push') q.push(Number(x)); else if (!q.length) res.push(-1); else res.push(op === 'pop' ? q.shift() : q[0]); } return res.join('\n'); },
    randomInput: () => { const ops = Array.from({ length: rand(1, 10) }, () => [`push ${rand(1, 9)}`, 'pop', 'peek'][rand(0, 2)]); ops.push('peek'); return `${ops.length}\n${ops.join('\n')}`; },
  }),
  problem({
    title: 'LRU cache',
    topic: 'Design', companyTier: 'D', companyTags: PRODUCT,
    statement: `Implement a cache with a fixed capacity. "get k" prints the value for key k, or -1 if it is not stored. "put k v" stores the value (updating it if k exists). Both operations count as a use of k. When adding a new key to a full cache, first remove the least recently used key. Every operation must be O(1). ${OPS_NOTE}`,
    inputFormat: 'First line: capacity and q. Next q lines: operations.',
    outputFormat: 'One line per get.',
    constraints: '1 ≤ capacity ≤ 3000, 1 ≤ q ≤ 2 × 10^5',
    tests: [
      { input: '2 9\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nput 4 4\nget 1\nget 3\nget 4', expectedOutput: '1\n-1\n-1\n3\n4' },
      { input: '1 4\nput 2 1\nget 2\nput 3 2\nget 2', expectedOutput: '1\n-1' },
      { input: '2 5\nput 1 1\nput 2 2\nput 1 10\nput 3 3\nget 1', expectedOutput: '10' },
    ],
    exampleCount: 1,
    explanation: 'Combine a hash map (key → node) with a doubly linked list ordered by recency. A use moves the node to the front; eviction removes the node at the back. Both are O(1) because the map finds the node and the list unlinks it without searching. In JavaScript a Map keeps insertion order, so deleting and re-inserting a key moves it to the end, and the first key is the least recently used. In an interview, expect to build the linked list yourself.',
    solve: (input) => {
      const l = lines(input); const [cap] = nums(l[0]); const m = new Map(); const res = [];
      for (const [op, a, b] of opLines(input, 1)) {
        const k = Number(a);
        if (op === 'get') { if (!m.has(k)) res.push(-1); else { const v = m.get(k); m.delete(k); m.set(k, v); res.push(v); } }
        else { if (m.has(k)) m.delete(k); else if (m.size === cap) m.delete(m.keys().next().value); m.set(k, Number(b)); }
      }
      return res.join('\n');
    },
    // A plain list with an explicit "last used" time on each entry.
    brute: (input) => {
      const l = lines(input); const [cap] = nums(l[0]); const items = []; let t = 0; const res = [];
      for (const [op, a, b] of opLines(input, 1)) {
        const k = Number(a); t++; const it = items.find((x) => x.k === k);
        if (op === 'get') { if (it) { it.t = t; res.push(it.v); } else res.push(-1); continue; }
        if (it) { it.v = Number(b); it.t = t; continue; }
        if (items.length === cap) { let o = 0; items.forEach((x, i) => { if (x.t < items[o].t) o = i; }); items.splice(o, 1); }
        items.push({ k, v: Number(b), t });
      }
      return res.join('\n');
    },
    randomInput: () => { const q = rand(1, 12); const ops = Array.from({ length: q }, () => (rand(0, 1) ? `get ${rand(1, 4)}` : `put ${rand(1, 4)} ${rand(1, 9)}`)); ops.push(`get ${rand(1, 4)}`); return `${rand(1, 3)} ${ops.length}\n${ops.join('\n')}`; },
  }),
  problem({
    title: 'LFU cache',
    topic: 'Design', companyTier: 'D', companyTags: PRODUCT,
    statement: `Implement a cache with a fixed capacity that evicts the least frequently used key. "get k" prints the value or -1; "put k v" stores or updates the value. Each get or put on an existing key adds 1 to its use count (a new key starts at 1). When adding a new key to a full cache, remove the key with the smallest count; if several are tied, remove the least recently used of them. ${OPS_NOTE}`,
    inputFormat: 'First line: capacity and q. Next q lines: operations.',
    outputFormat: 'One line per get.',
    constraints: '1 ≤ capacity ≤ 10^4, 1 ≤ q ≤ 2 × 10^5',
    tests: [
      { input: '2 10\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nget 3\nput 4 4\nget 1\nget 3\nget 4', expectedOutput: '1\n-1\n3\n-1\n3\n4' },
      { input: '1 4\nput 1 1\nput 2 2\nget 1\nget 2', expectedOutput: '-1\n2' },
      { input: '2 6\nput 1 1\nput 2 2\nget 2\nget 1\nput 3 3\nget 2', expectedOutput: '2\n1\n-1' },
    ],
    exampleCount: 1,
    explanation: 'Keep a map from key to (value, count), and for each count an ordered list of keys with that count (oldest use first), plus the current minimum count. A use moves the key from list f to list f + 1, and raises the minimum if list f just became empty. Eviction takes the oldest key of the minimum list; a new key resets the minimum to 1. Every operation is O(1). Scanning for the smallest count on each eviction would be O(capacity).',
    solve: (input) => {
      const l = lines(input); const [cap] = nums(l[0]); const node = new Map(); const bucket = new Map(); let minF = 0; const res = [];
      const touch = (k) => { const nd = node.get(k); const b = bucket.get(nd.f); b.delete(k); if (!b.size && minF === nd.f) minF++; nd.f++; if (!bucket.has(nd.f)) bucket.set(nd.f, new Map()); bucket.get(nd.f).set(k, true); };
      for (const [op, a, b] of opLines(input, 1)) {
        const k = Number(a);
        if (op === 'get') { if (!node.has(k)) res.push(-1); else { touch(k); res.push(node.get(k).v); } continue; }
        if (node.has(k)) { node.get(k).v = Number(b); touch(k); continue; }
        if (node.size === cap) { const b0 = bucket.get(minF); const old = b0.keys().next().value; b0.delete(old); node.delete(old); }
        node.set(k, { v: Number(b), f: 1 }); if (!bucket.has(1)) bucket.set(1, new Map()); bucket.get(1).set(k, true); minF = 1;
      }
      return res.join('\n');
    },
    brute: (input) => {
      const l = lines(input); const [cap] = nums(l[0]); const items = []; let t = 0; const res = [];
      for (const [op, a, b] of opLines(input, 1)) {
        const k = Number(a); t++; const it = items.find((x) => x.k === k);
        if (op === 'get') { if (it) { it.f++; it.t = t; res.push(it.v); } else res.push(-1); continue; }
        if (it) { it.v = Number(b); it.f++; it.t = t; continue; }
        if (items.length === cap) { let o = 0; items.forEach((x, i) => { if (x.f < items[o].f || (x.f === items[o].f && x.t < items[o].t)) o = i; }); items.splice(o, 1); }
        items.push({ k, v: Number(b), f: 1, t });
      }
      return res.join('\n');
    },
    randomInput: () => { const q = rand(1, 14); const ops = Array.from({ length: q }, () => (rand(0, 1) ? `get ${rand(1, 4)}` : `put ${rand(1, 4)} ${rand(1, 9)}`)); ops.push(`get ${rand(1, 4)}`); return `${rand(1, 3)} ${ops.length}\n${ops.join('\n')}`; },
  }),
  problem({
    title: 'Key-value store with history',
    topic: 'Design', companyTier: 'C', companyTags: MIDP,
    statement: `Implement a store where each key keeps all its past values. "set key value t" records value for key at time t (times of set operations are strictly increasing). "get key t" prints the value that key had at time t: the one set at the latest time ≤ t, or -1 if there is none. ${OPS_NOTE}`,
    inputFormat: 'First line: q. Next q lines: operations (keys and values are lowercase words).',
    outputFormat: 'One line per get.',
    constraints: '1 ≤ q ≤ 2 × 10^5, 1 ≤ t ≤ 10^9',
    tests: [
      { input: '5\nset foo bar 1\nget foo 1\nget foo 3\nset foo baz 4\nget foo 4', expectedOutput: 'bar\nbar\nbaz' },
      { input: '2\nset a x 5\nget a 4', expectedOutput: '-1' },
      { input: '4\nset a x 2\nset b y 3\nget b 10\nget c 10', expectedOutput: 'y\n-1' },
    ],
    exampleCount: 1,
    explanation: 'Keep, for every key, a list of (time, value) pairs. Set times only increase, so each list stays sorted just by appending. A get does a binary search for the last time ≤ t. Set is O(1) and get is O(log n), against O(n) for scanning the history on every get.',
    solve: (input) => {
      const store = new Map(); const res = [];
      for (const [op, key, a, b] of opLines(input, 1)) {
        if (op === 'set') { if (!store.has(key)) store.set(key, []); store.get(key).push([Number(b), a]); continue; }
        const h = store.get(key) || []; const t = Number(a); let lo = 0, hi = h.length - 1, ans = -1;
        while (lo <= hi) { const mid = (lo + hi) >> 1; if (h[mid][0] <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
        res.push(ans < 0 ? -1 : h[ans][1]);
      }
      return res.join('\n');
    },
    brute: (input) => {
      const log = []; const res = [];
      for (const [op, key, a, b] of opLines(input, 1)) {
        if (op === 'set') { log.push([key, a, Number(b)]); continue; }
        let best = null; for (const [k, v, t] of log) if (k === key && t <= Number(a) && (!best || t > best[1])) best = [v, t];
        res.push(best ? best[0] : -1);
      }
      return res.join('\n');
    },
    randomInput: () => {
      let t = 0; const ops = Array.from({ length: rand(1, 10) }, () => { if (rand(0, 1)) { t += rand(1, 3); return `set ${'ab'[rand(0, 1)]} ${randWord(2, 'xyz')} ${t}`; } return `get ${'abc'[rand(0, 2)]} ${rand(0, t + 2)}`; });
      ops.push(`get a ${rand(0, t + 2)}`); return `${ops.length}\n${ops.join('\n')}`;
    },
  }),
  problem({
    title: 'Hits in the last five minutes',
    topic: 'Design', companyTier: 'B', companyTags: MIDP,
    statement: `A website counts its hits. "hit t" records a hit at second t. "count t" prints how many hits happened in the last 300 seconds, from t − 299 to t inclusive. Times never decrease. ${OPS_NOTE}`,
    inputFormat: 'First line: q. Next q lines: operations.',
    outputFormat: 'One line per count.',
    constraints: '1 ≤ q ≤ 2 × 10^5, 1 ≤ t ≤ 2 × 10^9',
    tests: [
      { input: '7\nhit 1\nhit 2\nhit 3\ncount 4\nhit 300\ncount 300\ncount 301', expectedOutput: '3\n4\n3' },
      { input: '2\nhit 5\ncount 305', expectedOutput: '0' },
      { input: '4\nhit 10\nhit 10\nhit 10\ncount 309', expectedOutput: '3' },
    ],
    exampleCount: 1,
    explanation: 'Keep the hit times in a queue. Because times never decrease, the oldest hits are always at the front: before answering a count, drop hits older than t − 299 from the front, then the queue size is the answer. Each hit is added and removed once, so everything is O(1) amortised. Scanning all past hits per query is O(total hits) each.',
    solve: (input) => {
      const q = []; let head = 0; const res = [];
      for (const [op, x] of opLines(input, 1)) { const t = Number(x); if (op === 'hit') q.push(t); else { while (head < q.length && q[head] <= t - 300) head++; res.push(q.length - head); } }
      return res.join('\n');
    },
    brute: (input) => { const hits = []; const res = []; for (const [op, x] of opLines(input, 1)) { const t = Number(x); if (op === 'hit') hits.push(t); else res.push(hits.filter((h) => h >= t - 299 && h <= t).length); } return res.join('\n'); },
    randomInput: () => { let t = 1; const ops = Array.from({ length: rand(1, 12) }, () => { t += rand(0, 150); return `${rand(0, 1) ? 'hit' : 'count'} ${t}`; }); ops.push(`count ${t + rand(0, 300)}`); return `${ops.length}\n${ops.join('\n')}`; },
  }),
  problem({
    title: 'Prefix tree (trie)',
    topic: 'Design', companyTier: 'C', companyTags: MIDP,
    statement: `Implement a dictionary supporting "insert w" (add a word), "search w" (print YES if w was inserted, otherwise NO) and "prefix p" (print YES if some inserted word starts with p, otherwise NO). ${OPS_NOTE}`,
    inputFormat: 'First line: q. Next q lines: operations (lowercase words).',
    outputFormat: 'One line per search or prefix.',
    constraints: '1 ≤ q ≤ 10^5, word length ≤ 100',
    tests: [
      { input: '6\ninsert apple\nsearch apple\nsearch app\nprefix app\ninsert app\nsearch app', expectedOutput: 'YES\nNO\nYES\nYES' },
      { input: '2\nsearch a\nprefix a', expectedOutput: 'NO\nNO' },
      { input: '3\ninsert car\nprefix card\nprefix car', expectedOutput: 'NO\nYES' },
    ],
    exampleCount: 1,
    explanation: 'Store words in a tree where each edge is a letter: inserting walks down from the root, creating nodes as needed, and marks the last node as a word end. Search walks the same way and checks the end mark; prefix only checks that the walk succeeds. Each operation is O(word length), however many words are stored. Search vs prefix is exactly the end mark: "app" is a prefix of "apple" but not a word until it is inserted.',
    solve: (input) => {
      const root = {}; const res = [];
      const walk = (w, make) => { let n = root; for (const c of w) { if (!n[c]) { if (!make) return null; n[c] = {}; } n = n[c]; } return n; };
      for (const [op, w] of opLines(input, 1)) {
        if (op === 'insert') walk(w, true).$ = true;
        else { const n = walk(w, false); res.push(n && (op === 'prefix' || n.$) ? 'YES' : 'NO'); }
      }
      return res.join('\n');
    },
    brute: (input) => {
      const words = []; const res = [];
      for (const [op, w] of opLines(input, 1)) { if (op === 'insert') words.push(w); else res.push((op === 'search' ? words.includes(w) : words.some((x) => x.startsWith(w))) ? 'YES' : 'NO'); }
      return res.join('\n');
    },
    randomInput: () => { const ops = Array.from({ length: rand(1, 10) }, () => `${['insert', 'search', 'prefix'][rand(0, 2)]} ${randWord(rand(1, 3), 'ab')}`); ops.push(`search ${randWord(rand(1, 3), 'ab')}`); return `${ops.length}\n${ops.join('\n')}`; },
  }),
];

module.exports = [...advancedDp, ...graphs, ...design];
