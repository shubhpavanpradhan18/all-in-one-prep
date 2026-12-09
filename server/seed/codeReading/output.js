// "What does this program print?" in Python, Java, C++ or JavaScript.
//
// Each template builds a program in the shared format and works out the
// answer with its own small JavaScript model. check() runs the rendered
// JavaScript program instead, so the code students read is what gets
// verified, by a different route from the answer key. crossCheck.js also
// runs every variant in all four real languages.

const { LANGS, LANG_NAMES, renderProgram, runJsProgram } = require('./ir');

const TAGS = ['TCS', 'Infosys', 'Accenture', 'Capgemini', 'Amazon'];
const raw = (python, java, cpp, js) => ['raw', { python, java, cpp, js: js || java }];
const ask = (lang, prog) => `What does this ${LANG_NAMES[lang]} program print?\n\n${renderProgram(prog, lang)}`;
const check = ({ prog }) => runJsProgram(renderProgram(prog, 'js'));
const sp = (...v) => v.join(' ');

const templates = [
  {
    id: 'out-continue', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const n = r.int(8, 18), k = r.int(2, 5), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'total', 'int', '0'],
        ['for', 'i', '1', String(n), { incl: true }, [['if', `i % ${k} == 0`, [['continue']]], ['inc', 'total', 'i']]],
        ['print', ['total']],
      ] };
      let total = 0, skipped = 0; for (let i = 1; i <= n; i++) { if (i % k === 0) { skipped += i; continue; } total += i; }
      return {
        p: { prog }, text: ask(lang, prog), answer: String(total),
        distractors: [total + skipped, skipped, total - (n % k ? n : 0), total + k].map(String),
        explanation: `The loop runs i from 1 to ${n} and skips multiples of ${k} with continue. All of 1..${n} add up to ${total + skipped}; the skipped multiples add up to ${skipped}, so ${total} is printed.`,
      };
    },
    check,
  },
  {
    id: 'out-nested-pairs', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const n = r.int(4, 8), m = r.int(2, 4), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'count', 'int', '0'],
        ['for', 'i', '0', String(n), {}, [['for', 'j', 'i + 1', String(n), {}, [['if', `(i + j) % ${m} == 0`, [['inc', 'count', '1']]]]]]],
        ['print', ['count']],
      ] };
      const cnt = (jStart) => { let c = 0; for (let i = 0; i < n; i++) for (let j = jStart(i); j < n; j++) if ((i + j) % m === 0) c++; return c; };
      const ans = cnt((i) => i + 1);
      return {
        p: { prog }, text: ask(lang, prog), answer: String(ans),
        distractors: [cnt(() => 0), cnt((i) => i), ans + 1, ans * 2].map(String),
        explanation: `Only pairs with i < j are visited, because j starts at i + 1. Counting the pairs among 0..${n - 1} whose sum is divisible by ${m} gives ${ans}. Starting j at 0 would count every pair twice and add pairs with i = j.`,
      };
    },
    check,
  },
  {
    id: 'out-digits', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const n = r.int(102, 98765), mode = r.pick(['reverse', 'sum', 'even']), lang = r.pick(LANGS);
      const body = {
        reverse: [['set', 'result', 'result * 10 + n % 10']],
        sum: [['inc', 'result', 'n % 10']],
        even: [['if', 'n % 10 % 2 == 0', [['inc', 'result', '1']]]],
      }[mode];
      const prog = { main: [
        ['let', 'n', 'int', String(n)], ['let', 'result', 'int', '0'],
        ['while', 'n > 0', [...body, ['set', 'n', 'idiv(n, 10)']]],
        ['print', ['result']],
      ] };
      const ds = String(n).split('').map(Number);
      const vals = { reverse: Number([...ds].reverse().join('')), sum: ds.reduce((a, b) => a + b, 0), even: ds.filter((d) => d % 2 === 0).length };
      const ans = vals[mode];
      const what = { reverse: 'builds the digits in reverse order', sum: 'adds up the digits', even: 'counts the even digits' }[mode];
      return {
        p: { prog }, text: ask(lang, prog), answer: String(ans),
        distractors: [vals.reverse, vals.sum, vals.even, n, ds.length, ans + 1].filter((v) => v !== ans).map(String),
        explanation: `Each pass takes the last digit with n % 10 and removes it with integer division by 10, so the loop ${what} of ${n}, giving ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'out-recursion', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const mode = r.pick(['half', 'fib', 'sumto']), lang = r.pick(LANGS);
      let fn, n, model, wrong, how;
      if (mode === 'half') {
        n = r.int(10, 60);
        fn = { name: 'f', params: [['n', 'int']], ret: 'int', body: [['if', 'n <= 1', [['ret', '1']]], ['ret', 'fn(f, idiv(n, 2)) + n']] };
        model = (x) => (x <= 1 ? 1 : model(Math.floor(x / 2)) + x);
        const base0 = (x) => (x <= 1 ? 0 : base0(Math.floor(x / 2)) + x);
        wrong = [base0(n), (n * (n + 1)) / 2, n * 2, model(n) - 1];
        how = 'Each call halves n with integer division and adds n, until n reaches 1, which returns 1.';
      } else if (mode === 'fib') {
        n = r.int(5, 11);
        fn = { name: 'f', params: [['n', 'int']], ret: 'int', body: [['if', 'n < 2', [['ret', 'n']]], ['ret', 'fn(f, n - 1) + fn(f, n - 2)']] };
        model = (x) => (x < 2 ? x : model(x - 1) + model(x - 2));
        wrong = [model(n - 1), model(n + 1), model(n) + 1, 2 ** (n - 1)];
        how = `This is the Fibonacci sequence with f(0) = 0 and f(1) = 1, so it prints f(${n}).`;
      } else {
        n = r.int(4, 12);
        fn = { name: 'f', params: [['n', 'int']], ret: 'int', body: [['if', 'n == 0', [['ret', '0']]], ['ret', 'n * n + fn(f, n - 1)']] };
        model = (x) => (x === 0 ? 0 : x * x + model(x - 1));
        wrong = [(n * (n + 1)) / 2, model(n - 1), n * n, model(n) + n];
        how = `Each call adds n squared and recurses on n − 1, so it prints the sum of the squares from 1 to ${n}.`;
      }
      const prog = { functions: [fn], main: [['print', [`fn(f, ${n})`]]] };
      const ans = model(n);
      return { p: { prog }, text: ask(lang, prog), answer: String(ans), distractors: wrong.map(String), explanation: `${how} The result is ${ans}.` };
    },
    check,
  },
  {
    id: 'out-prefix', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const len = r.int(5, 6), a = Array.from({ length: len }, () => r.int(1, 9)), k = r.int(2, len - 1), mode = r.pick(['sum', 'max']), lang = r.pick(LANGS);
      const step = mode === 'sum' ? ['inc', 'a[i]', 'a[i - 1]'] : ['set', 'a[i]', 'amax(a[i], a[i - 1])'];
      const prog = { main: [['let', 'a', 'int[]', `arr(${a.join(', ')})`], ['for', 'i', '1', 'alen(a)', {}, [step]], ['print', [`a[${k}]`]]] };
      const b = [...a]; for (let i = 1; i < len; i++) b[i] = mode === 'sum' ? b[i] + b[i - 1] : Math.max(b[i], b[i - 1]);
      const ans = b[k];
      return {
        p: { prog }, text: ask(lang, prog), answer: String(ans),
        distractors: [a[k], b[k - 1], b[len - 1], a[k] + a[k - 1], ans + a[0]].map(String),
        explanation: mode === 'sum'
          ? `The loop turns each element into the sum of everything up to it (a prefix sum). a[${k}] becomes ${a.slice(0, k + 1).join(' + ')} = ${ans}.`
          : `The loop turns each element into the largest value seen so far. Up to index ${k} the largest is ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'out-pass-by-value', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const x = r.int(2, 9), y = r.int(2, 9), v = r.int(3, 12), mult = r.int(2, 4), lang = r.pick(LANGS);
      const prog = {
        functions: [{ name: 'update', params: [['a', 'int[]&'], ['v', 'int']], ret: 'void', body: [['inc', 'a[0]', 'v'], ['set', 'v', `v * ${mult}`]] }],
        main: [['let', 'a', 'int[]', `arr(${x}, ${y})`], ['let', 'v', 'int', String(v)], ['call', 'fn(update, a, v)'], ['print', ['a[0]', 'v']]],
      };
      const ans = sp(x + v, v);
      return {
        p: { prog }, text: ask(lang, prog), answer: ans,
        distractors: [sp(x + v, v * mult), sp(x, v), sp(x, v * mult), sp(x + v * mult, v * mult)],
        explanation: `The function receives a reference to the same array, so a[0] really becomes ${x} + ${v} = ${x + v}. The number v is copied into the function, so doubling it there does not change the caller's v, which stays ${v}.`,
      };
    },
    check,
  },
  {
    id: 'out-short-circuit', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const n = r.int(8, 15), a = r.int(2, 4), b = r.int(2, 5), op = r.pick(['||', '&&']), lang = r.pick(LANGS);
      const prog = {
        globals: [['calls', 'int', '0']],
        functions: [{ name: 'check', params: [['x', 'int']], ret: 'bool', globals: ['calls'], body: [['inc', 'calls', '1'], ['ret', `x % ${b} == 0`]] }],
        main: [['let', 'hits', 'int', '0'], ['for', 'i', '0', String(n), {}, [['if', `i % ${a} == 0 ${op} fn(check, i)`, [['inc', 'hits', '1']]]]], ['print', ['hits', 'calls']]],
      };
      let hits = 0, calls = 0;
      for (let i = 0; i < n; i++) {
        const first = i % a === 0;
        const evalCheck = () => { calls++; return i % b === 0; };
        if (op === '||' ? first || evalCheck() : first && evalCheck()) hits++;
      }
      let hitsAll = 0; for (let i = 0; i < n; i++) if (op === '||' ? i % a === 0 || i % b === 0 : i % a === 0 && i % b === 0) hitsAll++;
      const ans = sp(hits, calls);
      return {
        p: { prog }, text: ask(lang, prog), answer: ans,
        distractors: [sp(hits, n), sp(hitsAll, n - calls), sp(n - hits, calls), sp(hits, calls + 1)],
        explanation: `The second condition is only evaluated when the first does not already decide the result (short-circuit evaluation). With ${op === '||' ? 'OR, check() runs only when i is not a multiple of ' + a : 'AND, check() runs only when i is a multiple of ' + a}, so it is called ${calls} times, and the if succeeds ${hits} times.`,
      };
    },
    check,
  },
  {
    id: 'out-bitwise', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const x = r.int(5, 31), y = r.int(3, 31), s = r.int(1, 3), mode = r.pick(['logic', 'shift']), lang = r.pick(LANGS);
      const exprs = mode === 'logic' ? ['x & y', 'x | y', 'x ^ y'] : [`x << ${s}`, `y >> ${s}`];
      const prog = { main: [['let', 'x', 'int', String(x)], ['let', 'y', 'int', String(y)], ['print', exprs]] };
      const ans = mode === 'logic' ? sp(x & y, x | y, x ^ y) : sp(x << s, y >> s);
      const bin = (v) => v.toString(2);
      return {
        p: { prog }, text: ask(lang, prog), answer: ans,
        distractors: mode === 'logic'
          ? [sp(x | y, x & y, x ^ y), sp(x & y, x ^ y, x | y), sp(x & y, x | y, x + y), sp(x * y, x + y, x - y)]
          : [sp(x >> s, y << s), sp(x * s, Math.floor(y / s)), sp(x << (s + 1), y >> s), sp(x * 2, Math.floor(y / 2))],
        explanation: mode === 'logic'
          ? `In binary, x = ${bin(x)} and y = ${bin(y)}. AND keeps bits set in both (${x & y}), OR keeps bits set in either (${x | y}), XOR keeps bits set in exactly one (${x ^ y}).`
          : `Shifting left by ${s} multiplies by 2^${s} (${x} → ${x << s}); shifting right by ${s} divides by 2^${s} and drops the remainder (${y} → ${y >> s}).`,
      };
    },
    check,
  },
  {
    id: 'out-precedence', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const b = r.int(3, 7), a = r.int(b + 2, 40), c = r.int(2, 6), lang = r.pick(LANGS);
      const prog = { main: [['let', 'a', 'int', String(a)], ['let', 'b', 'int', String(b)], ['let', 'c', 'int', String(c)], ['print', ['a % b * c + idiv(a, b)']]] };
      const ans = ((a % b) * c) + Math.floor(a / b);
      return {
        p: { prog }, text: ask(lang, prog), answer: String(ans),
        distractors: [a % (b * c) + Math.floor(a / b), (a % b) * (c + Math.floor(a / b)), (a % b) * c, ans + 1].map(String),
        explanation: `%, * and integer division have the same precedence and are applied left to right, before +. So it is (${a} % ${b}) × ${c} + (${a} ÷ ${b} rounded down) = ${a % b} × ${c} + ${Math.floor(a / b)} = ${ans}.`,
      };
    },
    check,
  },
  {
    id: 'out-while-limit', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const L = r.int(10, 70), lang = r.pick(LANGS);
      const prog = { main: [['let', 'total', 'int', '0'], ['let', 'i', 'int', '0'], ['while', `total <= ${L}`, [['inc', 'i', '1'], ['inc', 'total', 'i']]], ['print', ['i', 'total']]] };
      let total = 0, i = 0; while (total <= L) { i++; total += i; }
      const ans = sp(i, total);
      return {
        p: { prog }, text: ask(lang, prog), answer: ans,
        distractors: [sp(i - 1, total - i), sp(i + 1, total + i + 1), sp(i, total - i), sp(i - 1, total)],
        explanation: `The loop keeps adding 1, 2, 3, … while the total is at most ${L}. It stops right after the total first goes above ${L}: after adding ${i}, the total is ${total}.`,
      };
    },
    check,
  },
  {
    id: 'out-stack-queue', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const kind = r.pick(['stack', 'queue']), lang = r.pick(LANGS);
      const ops = []; let size = 0; const nOps = r.int(6, 9);
      for (let k = 0; k < nOps; k++) { if (size > 1 && r.int(0, 2) === 0) { ops.push(null); size--; } else { ops.push(r.int(1, 9)); size++; } }
      const S = kind === 'stack';
      const decl = S ? raw('s = []', 'Deque<Integer> s = new ArrayDeque<>();', 'stack<int> s;', 'const s = [];') : raw('q = []', 'Deque<Integer> q = new ArrayDeque<>();', 'queue<int> q;', 'const q = [];');
      const lines = ops.map((v) => (v === null
        ? (S ? raw('s.pop()', 's.pop();', 's.pop();', 's.pop();') : raw('q.pop(0)', 'q.poll();', 'q.pop();', 'q.shift();'))
        : (S ? raw(`s.append(${v})`, `s.push(${v});`, `s.push(${v});`, `s.push(${v});`) : raw(`q.append(${v})`, `q.offer(${v});`, `q.push(${v});`, `q.push(${v});`))));
      const show = S
        ? raw('print(len(s), s[-1])', 'System.out.println(s.size() + " " + s.peek());', 'cout << s.size() << " " << s.top() << endl;', 'console.log(s.length, s[s.length - 1]);')
        : raw('print(len(q), q[0])', 'System.out.println(q.size() + " " + q.peek());', 'cout << q.size() << " " << q.front() << endl;', 'console.log(q.length, q[0]);');
      const prog = { main: [decl, ...lines, show] };
      const st = [], qu = [];
      for (const v of ops) { if (v === null) { st.pop(); qu.shift(); } else { st.push(v); qu.push(v); } }
      const top = S ? st[st.length - 1] : qu[0];
      const other = S ? qu[0] : st[st.length - 1];
      const ans = sp(st.length, top);
      return {
        p: { prog }, text: ask(lang, prog), answer: ans,
        distractors: [sp(st.length, other), sp(ops.filter((v) => v !== null).length, top), sp(st.length + 1, top), sp(st.length, S ? st[0] : qu[qu.length - 1])],
        explanation: S
          ? `A stack is last in, first out: each pop removes the most recently pushed value. After all the operations it holds ${st.join(', ')}, so the size is ${st.length} and the top is ${top}.`
          : `A queue is first in, first out: each removal takes the oldest value. After all the operations it holds ${qu.join(', ')}, so the size is ${qu.length} and the front is ${top}.`,
      };
    },
    check,
  },
  {
    id: 'out-string-build', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const w = Array.from({ length: r.int(5, 7) }, () => 'abcdeklmnoprst'[r.int(0, 13)]).join(''), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'w', 'str', `"${w}"`], ['let', 'res', 'str', '""'],
        ['for', 'i', '0', 'slen(w)', {}, [['if', 'i % 2 == 0', [['inc', 'res', 'ch(w, i)']], [['set', 'res', 'cstr(ch(w, i)) + res']]]]],
        ['print', ['res']],
      ] };
      let res = ''; for (let i = 0; i < w.length; i++) res = i % 2 === 0 ? res + w[i] : w[i] + res;
      const evens = [...w].filter((_, i) => i % 2 === 0).join(''), odds = [...w].filter((_, i) => i % 2 === 1).join('');
      return {
        p: { prog }, text: ask(lang, prog), answer: res,
        distractors: [w, [...w].reverse().join(''), evens + odds, [...odds].reverse().join('') + [...evens].reverse().join(''), odds + evens],
        explanation: `Characters at even positions are added to the end; characters at odd positions are added to the front. So the odd-position characters (${odds}) end up reversed at the front, followed by the even-position characters (${evens}) in order: ${res}.`,
      };
    },
    check,
  },
  {
    id: 'out-map-count', topic: 'Predict the Output', companyTier: 'A',
    generate(r) {
      const w = Array.from({ length: r.int(7, 10) }, () => 'abcde'[r.int(0, 4)]).join(''), c = r.pick([...w]), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'w', 'str', `"${w}"`], ['let', 'freq', 'map', null],
        ['each', 'ch', 'char', 'w', [['call', 'mapInc(freq, ch)']]],
        ['print', [`mapGet(freq, '${c}')`, 'mapSize(freq)']],
      ] };
      const count = [...w].filter((x) => x === c).length, distinct = new Set(w).size;
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(count, distinct),
        distractors: [sp(count, w.length), sp(distinct, count), sp(count + 1, distinct), sp(count, distinct + 1)],
        explanation: `The map counts each character of "${w}". '${c}' appears ${count} times, and the map has one entry per distinct character: ${distinct}.`,
      };
    },
    check,
  },
  {
    id: 'out-reverse-range', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const len = 6, a = Array.from({ length: len }, () => r.int(1, 9)), L = r.int(0, 2), R = r.int(L + 2, len - 1), lang = r.pick(LANGS);
      const swap = raw('a[i], a[j] = a[j], a[i]', 'int t = a[i]; a[i] = a[j]; a[j] = t;', 'swap(a[i], a[j]);', '[a[i], a[j]] = [a[j], a[i]];');
      const prog = { main: [
        ['let', 'a', 'int[]', `arr(${a.join(', ')})`], ['let', 'i', 'int', String(L)], ['let', 'j', 'int', String(R)],
        ['while', 'i < j', [swap, ['inc', 'i', '1'], ['set', 'j', 'j - 1']]],
        ['let', 'score', 'int', '0'], ['for', 'k', '0', 'alen(a)', {}, [['inc', 'score', 'a[k] * k']]],
        ['print', ['score']],
      ] };
      const b = [...a]; for (let i = L, j = R; i < j; i++, j--) [b[i], b[j]] = [b[j], b[i]];
      const score = (x) => x.reduce((s, v, k) => s + v * k, 0);
      const full = [...a].reverse();
      const half = [...a]; for (let i = L, j = R - 1; i < j; i++, j--) [half[i], half[j]] = [half[j], half[i]];
      return {
        p: { prog }, text: ask(lang, prog), answer: String(score(b)),
        distractors: [score(a), score(full), score(half), score(b) + 1].map(String),
        explanation: `The while loop reverses the part of the array from index ${L} to ${R}, giving [${b.join(', ')}]. The score adds each value times its index: ${score(b)}.`,
      };
    },
    check,
  },

  // ---------------------------------------------------------- added: harder programs
  {
    id: 'out-nested-calls', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const a = r.int(2, 4), b = r.int(1, 5), c = r.int(1, 6), x = r.int(3, 9), lang = r.pick(LANGS);
      const prog = {
        functions: [
          { name: 'f', params: [['x', 'int']], ret: 'int', body: [['ret', `x * ${a} + ${b}`]] },
          { name: 'g', params: [['x', 'int']], ret: 'int', body: [['ret', `x - ${c}`]] },
        ],
        main: [['let', 'x', 'int', String(x)], ['print', ['fn(f, fn(g, x))', 'fn(g, fn(f, x))']]],
      };
      const f = (v) => v * a + b, g = (v) => v - c;
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(f(g(x)), g(f(x))),
        distractors: [sp(g(f(x)), f(g(x))), sp(f(x), g(x)), sp(f(g(x)), f(g(x))), sp(f(x) + g(x), g(f(x)))],
        explanation: `Inner calls run first. f(g(${x})) = f(${g(x)}) = ${f(g(x))}, and g(f(${x})) = g(${f(x)}) = ${g(f(x))}. The order of composition matters.`,
      };
    },
    check,
  },
  {
    id: 'out-fib-calls', topic: 'Predict the Output', companyTier: 'C',
    generate(r) {
      const n = r.int(3, 8), lang = r.pick(LANGS);
      const prog = {
        globals: [['calls', 'int', '0']],
        functions: [{ name: 'fib', params: [['n', 'int']], ret: 'int', globals: ['calls'], body: [
          ['inc', 'calls', '1'], ['if', 'n < 2', [['ret', 'n']]], ['ret', 'fn(fib, n - 1) + fn(fib, n - 2)'],
        ] }],
        main: [['let', 'v', 'int', `fn(fib, ${n})`], ['print', ['v', 'calls']]],
      };
      const fib = (k) => (k < 2 ? k : fib(k - 1) + fib(k - 2));
      let calls = 0; const count = (k) => { calls++; if (k < 2) return k; return count(k - 1) + count(k - 2); }; count(n);
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(fib(n), calls),
        distractors: [sp(fib(n), n), sp(fib(n), calls - 1), sp(fib(n + 1), calls), sp(fib(n), 2 ** n)],
        explanation: `fib(${n}) = ${fib(n)}. The counter goes up once per call, including the calls for n = 0 and 1. Plain recursive Fibonacci makes ${calls} calls here; the number of calls grows exponentially, which is why memoisation matters.`,
      };
    },
    check,
  },
  {
    id: 'out-collatz', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const n = r.int(5, 40), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'n', 'int', String(n)], ['let', 'steps', 'int', '0'], ['let', 'peak', 'int', 'n'],
        ['while', 'n != 1', [
          ['if', 'n % 2 == 0', [['set', 'n', 'idiv(n, 2)']], [['set', 'n', '3 * n + 1']]],
          ['inc', 'steps', '1'], ['set', 'peak', 'amax(peak, n)'],
        ]],
        ['print', ['steps', 'peak']],
      ] };
      let m = n, steps = 0, peak = n, odd = 0; while (m !== 1) { if (m % 2 === 0) m /= 2; else { m = 3 * m + 1; odd++; } steps++; peak = Math.max(peak, m); }
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(steps, peak),
        distractors: [sp(steps + 1, peak), sp(steps - 1, peak), sp(odd, peak), sp(steps, n)],
        explanation: `Starting from ${n}: halve even numbers, and turn odd numbers into 3n + 1, until reaching 1. That takes ${steps} steps, and the largest value reached is ${peak}.`,
      };
    },
    check,
  },
  {
    id: 'out-nested-break', topic: 'Predict the Output', companyTier: 'C',
    generate(r) {
      const n = r.int(3, 7), m = r.int(2, 6), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'count', 'int', '0'],
        ['for', 'i', '0', String(n), {}, [['for', 'j', '0', String(m), {}, [['if', 'j == i', [['break']]], ['inc', 'count', '1']]]]],
        ['print', ['count']],
      ] };
      let count = 0; for (let i = 0; i < n; i++) count += Math.min(i, m);
      let noCap = 0; for (let i = 0; i < n; i++) noCap += i;
      return {
        p: { prog }, text: ask(lang, prog), answer: String(count),
        distractors: [n * m, noCap, n * m - Math.min(n, m), 0].map(String),
        explanation: `break leaves only the inner loop. For each i, the inner loop counts j = 0 … i − 1 and stops at j = i, but never more than ${m} values. Adding min(i, ${m}) for i = 0 to ${n - 1} gives ${count}.`,
      };
    },
    check,
  },
  {
    id: 'out-bubble-pass', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const a = Array.from({ length: 5 }, () => r.int(1, 20)), passes = r.int(1, 2), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'a', 'int[]', `arr(${a.join(', ')})`],
        ['for', 'p', '0', String(passes), {}, [['for', 'i', '0', 'alen(a) - 1', {}, [
          ['if', 'a[i] > a[i + 1]', [['let', 't', 'int', 'a[i]'], ['set', 'a[i]', 'a[i + 1]'], ['set', 'a[i + 1]', 't']]],
        ]]]],
        ['print', ['a[0]', 'a[2]', 'a[4]']],
      ] };
      const b = [...a]; for (let p = 0; p < passes; p++) for (let i = 0; i < 4; i++) if (b[i] > b[i + 1]) [b[i], b[i + 1]] = [b[i + 1], b[i]];
      const sorted = [...a].sort((x, y) => x - y);
      const one = [...a]; for (let i = 0; i < 4; i++) if (one[i] > one[i + 1]) [one[i], one[i + 1]] = [one[i + 1], one[i]];
      const pick = (x) => sp(x[0], x[2], x[4]);
      return {
        p: { prog }, text: ask(lang, prog), answer: pick(b),
        distractors: [pick(sorted), pick(a), pick(one), pick([...b].reverse())],
        explanation: `Each pass of bubble sort swaps neighbours that are out of order, carrying the largest remaining value to the end. After ${passes} pass${passes > 1 ? 'es' : ''} the array is [${b.join(', ')}], which is not necessarily fully sorted.`,
      };
    },
    check,
  },
  {
    id: 'out-digital-root', topic: 'Predict the Output', companyTier: 'C',
    generate(r) {
      const n = r.int(100, 99999), lang = r.pick(LANGS);
      const prog = {
        functions: [{ name: 'root', params: [['n', 'int']], ret: 'int', body: [
          ['if', 'n < 10', [['ret', 'n']]],
          ['let', 's', 'int', '0'],
          ['while', 'n > 0', [['inc', 's', 'n % 10'], ['set', 'n', 'idiv(n, 10)']]],
          ['ret', 'fn(root, s)'],
        ] }],
        main: [['print', [`fn(root, ${n})`]]],
      };
      const ds = (x) => String(x).split('').reduce((t, d) => t + Number(d), 0);
      let v = n; const chain = [n]; while (v >= 10) { v = ds(v); chain.push(v); }
      return {
        p: { prog }, text: ask(lang, prog), answer: String(v),
        distractors: [ds(n), n % 10, String(n).length, v + 1].map(String),
        explanation: `The function adds up the digits and calls itself again until one digit is left: ${chain.join(' → ')}. So it prints ${v}.`,
      };
    },
    check,
  },
  {
    id: 'out-two-pointer', topic: 'Predict the Output', companyTier: 'C',
    generate(r) {
      const a = [...new Set(Array.from({ length: 7 }, () => r.int(1, 20)))].sort((x, y) => x - y), t = r.int(8, 30), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'a', 'int[]', `arr(${a.join(', ')})`], ['let', 'i', 'int', '0'], ['let', 'j', 'int', 'alen(a) - 1'], ['let', 'steps', 'int', '0'],
        ['while', 'i < j', [
          ['let', 's', 'int', 'a[i] + a[j]'],
          ['if', `s == ${t}`, [['break']]],
          ['if', `s < ${t}`, [['inc', 'i', '1']], [['set', 'j', 'j - 1']]],
          ['inc', 'steps', '1'],
        ]],
        ['print', ['i', 'j', 'steps']],
      ] };
      let i = 0, j = a.length - 1, steps = 0; while (i < j) { const s2 = a[i] + a[j]; if (s2 === t) break; if (s2 < t) i++; else j--; steps++; }
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(i, j, steps),
        distractors: [sp(i, j, steps + 1), sp(j, i, steps), sp(i + 1, j, steps), sp(0, a.length - 1, steps)],
        explanation: `The pointers start at both ends of [${a.join(', ')}]. A sum below ${t} moves i right; a sum above moves j left. ${i < j ? `They stop at a[${i}] + a[${j}] = ${t}` : `They meet without finding ${t}`} after ${steps} moves.`,
      };
    },
    check,
  },
  {
    id: 'out-gcd-lcm', topic: 'Predict the Output', companyTier: 'B',
    generate(r) {
      const g0 = r.int(2, 9), a = g0 * r.int(2, 9), b = g0 * r.int(2, 9), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'a', 'int', String(a)], ['let', 'b', 'int', String(b)], ['let', 'x', 'int', 'a'], ['let', 'y', 'int', 'b'],
        ['while', 'y != 0', [['let', 't', 'int', 'x % y'], ['set', 'x', 'y'], ['set', 'y', 't']]],
        ['print', ['x', 'idiv(a * b, x)']],
      ] };
      let x = a, y = b; while (y) [x, y] = [y, x % y];
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(x, (a * b) / x),
        distractors: [sp(x, a * b), sp(Math.min(a, b), (a * b) / Math.min(a, b)), sp(g0, a * b), sp(x, Math.max(a, b))],
        explanation: `The loop is Euclid's algorithm, so x ends as gcd(${a}, ${b}) = ${x}. Then a × b ÷ gcd gives the lcm: ${a * b} ÷ ${x} = ${(a * b) / x}.`,
      };
    },
    check,
  },
  {
    id: 'out-most-frequent', topic: 'Predict the Output', companyTier: 'C',
    generate(r) {
      const w = Array.from({ length: r.int(7, 11) }, () => 'abcde'[r.int(0, 4)]).join(''), lang = r.pick(LANGS);
      const prog = { main: [
        ['let', 'w', 'str', `"${w}"`], ['let', 'freq', 'map', null],
        ['each', 'c', 'char', 'w', [['call', 'mapInc(freq, c)']]],
        ['let', 'best', 'char', 'ch(w, 0)'],
        ['each', 'c', 'char', 'w', [['if', 'mapGet(freq, c) > mapGet(freq, best)', [['set', 'best', 'c']]]]],
        ['print', ['best', 'mapGet(freq, best)']],
      ] };
      const f = {}; for (const c of w) f[c] = (f[c] || 0) + 1;
      let best = w[0]; for (const c of w) if (f[c] > f[best]) best = c;
      const max = f[best];
      const last = [...w].reverse().find((c) => f[c] === max);
      const firstSorted = Object.keys(f).sort().find((c) => f[c] === max);
      return {
        p: { prog }, text: ask(lang, prog), answer: sp(best, max),
        distractors: [sp(last, max), sp(firstSorted, max), sp(w[0], f[w[0]]), sp(best, max + 1)],
        explanation: `The map counts each letter of "${w}". The second loop keeps the first letter (in word order) with the highest count, because it only replaces best on a strictly greater count. "${best}" appears ${max} times.`,
      };
    },
    check,
  },
];

module.exports = templates.map((t) => ({ ...t, companyTags: TAGS }));
