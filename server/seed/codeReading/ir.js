// One small description of a program, rendered as Python, Java, C++ or
// JavaScript. Writing each snippet once and printing it four ways keeps the
// languages in step; crossCheck.js then compiles and runs all four to prove
// they really behave the same.
//
// Statements (arrays):
//   ['let', name, type, expr]          declare and assign
//   ['set', target, expr]              assign
//   ['inc', target, expr]              target += expr
//   ['for', v, from, to, opts?, body]  counting loop; opts: { step, incl }
//   ['each', v, vtype, coll, body]     for-each over an array or a string
//   ['while', cond, body]
//   ['if', cond, body, elseBody?]      elseBody may itself be [['if', ...]] for else-if
//   ['ret', expr]  ['break']  ['continue']
//   ['print', [exprs]]                 values printed on one line, space-separated
//   ['raw', { python, java, cpp, js }] a line written separately per language
//   ['call', expr]                     an expression statement
// Any statement can carry a `mark` (third-from-last style is avoided: use
// mark(stmt, name)) so a question can point at its line.
//
// Expressions are strings in a neutral syntax: && || ! true false, plus
// helper calls alen(a) slen(s) ch(s, i) idiv(a, b) cstr(c) arr(1, 2)
// mapInc(m, k) mapGet(m, k) mapSize(m) amin(a, b) amax(a, b) and the
// constants NEG_INF / POS_INF.

const LANGS = ['python', 'java', 'cpp', 'js'];
const LANG_NAMES = { python: 'Python', java: 'Java', cpp: 'C++', js: 'JavaScript' };

const camel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const fname = (name, lang) => (lang === 'python' ? name : camel(name));

// ---------------------------------------------------------------- expressions
function splitArgs(s) {
  const out = []; let depth = 0, cur = '', q = null;
  for (const c of s) {
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    if (c === ')' || c === ']' || c === '}') depth--;
    if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const P = (e) => (/[\s+\-*/%]/.test(e.trim()) && !/^-?\d+$/.test(e.trim()) ? `(${e})` : e);

const HELPERS = {
  alen: { python: (a) => `len(${a})`, java: (a) => `${a}.length`, cpp: (a) => `${a}.size()`, js: (a) => `${a}.length` },
  slen: { python: (a) => `len(${a})`, java: (a) => `${a}.length()`, cpp: (a) => `${a}.size()`, js: (a) => `${a}.length` },
  ch: { python: (s, i) => `${s}[${i}]`, java: (s, i) => `${s}.charAt(${i})`, cpp: (s, i) => `${s}[${i}]`, js: (s, i) => `${s}[${i}]` },
  // Operands with operators get brackets, so idiv(low + high, 2) stays (low + high) / 2.
  idiv: { python: (a, b) => `${P(a)} // ${P(b)}`, java: (a, b) => `${P(a)} / ${P(b)}`, cpp: (a, b) => `${P(a)} / ${P(b)}`, js: (a, b) => `Math.floor(${P(a)} / ${P(b)})` },
  cstr: { python: (c) => c, java: (c) => `String.valueOf(${c})`, cpp: (c) => `string(1, ${c})`, js: (c) => c },
  arr: { python: (...v) => `[${v.join(', ')}]`, java: (...v) => `new int[]{${v.join(', ')}}`, cpp: (...v) => `{${v.join(', ')}}`, js: (...v) => `[${v.join(', ')}]` },
  mapInc: { python: (m, k) => `${m}[${k}] = ${m}.get(${k}, 0) + 1`, java: (m, k) => `${m}.put(${k}, ${m}.getOrDefault(${k}, 0) + 1)`, cpp: (m, k) => `${m}[${k}]++`, js: (m, k) => `${m}[${k}] = (${m}[${k}] || 0) + 1` },
  mapGet: { python: (m, k) => `${m}.get(${k}, 0)`, java: (m, k) => `${m}.getOrDefault(${k}, 0)`, cpp: (m, k) => `${m}[${k}]`, js: (m, k) => `(${m}[${k}] || 0)` },
  mapSize: { python: (m) => `len(${m})`, java: (m) => `${m}.size()`, cpp: (m) => `${m}.size()`, js: (m) => `Object.keys(${m}).length` },
  amin: { python: (a, b) => `min(${a}, ${b})`, java: (a, b) => `Math.min(${a}, ${b})`, cpp: (a, b) => `min(${a}, ${b})`, js: (a, b) => `Math.min(${a}, ${b})` },
  amax: { python: (a, b) => `max(${a}, ${b})`, java: (a, b) => `Math.max(${a}, ${b})`, cpp: (a, b) => `max(${a}, ${b})`, js: (a, b) => `Math.max(${a}, ${b})` },
  fn: { python: (n, ...a) => `${n}(${a.join(', ')})`, java: (n, ...a) => `${camel(n)}(${a.join(', ')})`, cpp: (n, ...a) => `${camel(n)}(${a.join(', ')})`, js: (n, ...a) => `${camel(n)}(${a.join(', ')})` },
};
const CONSTS = {
  NEG_INF: { python: "float('-inf')", java: 'Integer.MIN_VALUE', cpp: 'INT_MIN', js: '-Infinity' },
  POS_INF: { python: "float('inf')", java: 'Integer.MAX_VALUE', cpp: 'INT_MAX', js: 'Infinity' },
};

function tx(expr, lang) {
  let s = String(expr);
  // Helper calls, innermost first by recursion on arguments.
  let out = ''; let i = 0;
  while (i < s.length) {
    const m = /^[A-Za-z_]\w*\(/.exec(s.slice(i));
    const prev = i > 0 ? s[i - 1] : '';
    if (m && !/[\w.]/.test(prev) && HELPERS[m[0].slice(0, -1)]) {
      const name = m[0].slice(0, -1); let depth = 1, j = i + m[0].length, q = null;
      for (; j < s.length && depth; j++) {
        const c = s[j];
        if (q) { if (c === q) q = null; continue; }
        if (c === '"' || c === "'") q = c; else if (c === '(') depth++; else if (c === ')') depth--;
      }
      const inner = s.slice(i + m[0].length, j - 1);
      out += HELPERS[name][lang](...splitArgs(inner).map((a) => tx(a, lang)));
      i = j;
    } else { out += s[i]; i++; }
  }
  s = out;
  for (const [k, v] of Object.entries(CONSTS)) s = s.replace(new RegExp(`\\b${k}\\b`, 'g'), v[lang]);
  if (lang === 'python') {
    s = s.replace(/&&/g, 'and').replace(/\|\|/g, 'or').replace(/!(?!=)/g, 'not ').replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False');
  }
  return s;
}

// ---------------------------------------------------------------- types
const TYPES = {
  int: { java: 'int', cpp: 'int', js: 'let' },
  bool: { java: 'boolean', cpp: 'bool', js: 'let' },
  str: { java: 'String', cpp: 'string', js: 'let' },
  char: { java: 'char', cpp: 'char', js: 'let' },
  'int[]': { java: 'int[]', cpp: 'vector<int>', js: 'let' },
  'int[]&': { java: 'int[]', cpp: 'vector<int>&', js: 'let' },
  map: { java: 'Map<Character, Integer>', cpp: 'unordered_map<char, int>', js: 'const' },
};
const typeName = (t, lang) => TYPES[t][lang];

function decl(name, type, expr, lang) {
  if (type === 'map') {
    if (lang === 'python') return `${name} = {}`;
    if (lang === 'java') return `Map<Character, Integer> ${name} = new HashMap<>();`;
    if (lang === 'cpp') return `unordered_map<char, int> ${name};`;
    return `const ${name} = {};`;
  }
  const e = tx(expr, lang);
  if (lang === 'python') return `${name} = ${e}`;
  if (lang === 'js') return `let ${name} = ${e};`;
  if (lang === 'cpp' && type === 'int[]' && e.startsWith('{')) return `vector<int> ${name} = ${e};`;
  if (lang === 'java' && type === 'int[]' && e.startsWith('new int[]')) return `int[] ${name} = ${e.replace('new int[]', '')};`;
  return `${typeName(type, lang)} ${name} = ${e};`;
}

// ---------------------------------------------------------------- statements
const semi = (lang, s) => (lang === 'python' ? s : `${s};`);
const IND = '    ';

// Renders statements into lines: { text, mark } so questions can find lines.
function renderBlock(stmts, lang, depth, out, ctx) {
  const pad = IND.repeat(depth);
  const push = (text, mark) => out.push({ text: pad + text, mark });
  for (const st0 of stmts) {
    // A variant set to null means "this line is deleted in that version".
    const st = st0.variants ? (ctx.version in st0.variants ? st0.variants[ctx.version] : st0.variants.default) : st0;
    if (st == null) continue;
    const mark = st0.mark || st.mark;
    const [k] = st;
    if (k === 'let') push(decl(st[1], st[2], st[3], lang), mark);
    else if (k === 'set') push(semi(lang, `${tx(st[1], lang)} = ${tx(st[2], lang)}`), mark);
    else if (k === 'inc') push(semi(lang, `${tx(st[1], lang)} += ${tx(st[2], lang)}`), mark);
    else if (k === 'call') push(semi(lang, tx(st[1], lang)), mark);
    else if (k === 'ret') push(semi(lang, `return ${tx(st[1], lang)}`), mark);
    else if (k === 'break' || k === 'continue') push(semi(lang, k), mark);
    else if (k === 'raw') push(st[1][lang], mark);
    else if (k === 'print') {
      const vals = st[1].map((e) => tx(e, lang));
      if (lang === 'python') push(`print(${vals.join(', ')})`, mark);
      else if (lang === 'js') push(`console.log(${vals.join(', ')});`, mark);
      else if (lang === 'java') push(`System.out.println(${vals.length === 1 ? (/^[\w.]+$/.test(vals[0]) ? vals[0] : `(${vals[0]})`) : vals.map((v) => (/^[\w.()]+$/.test(v) ? v : `(${v})`)).join(' + " " + ')});`, mark);
      else push(`cout << ${vals.map((v) => (/^[\w.()[\]]+$/.test(v) ? v : `(${v})`)).join(' << " " << ')} << endl;`, mark);
    } else if (k === 'for') {
      const [, v, from, to, opts = {}, body] = st;
      const step = opts.step || 1; const incl = !!opts.incl;
      const f = tx(from, lang), t = tx(to, lang);
      if (lang === 'python') {
        const lit = /^-?\d+$/.test(t);
        const end = incl ? (lit ? String(Number(t) + (step > 0 ? 1 : -1)) : step > 0 ? `${t} + 1` : `${t} - 1`) : t;
        const args = step === 1 ? (f === '0' ? [end] : [f, end]) : [f, end, String(step)];
        push(`for ${v} in range(${args.join(', ')}):`, mark);
      } else {
        const cmp = step > 0 ? (incl ? '<=' : '<') : (incl ? '>=' : '>');
        const upd = step === 1 ? `${v}++` : step === -1 ? `${v}--` : `${v} += ${step}`;
        push(`for (${lang === 'js' ? 'let' : 'int'} ${v} = ${f}; ${v} ${cmp} ${t}; ${upd}) {`, mark);
      }
      renderBlock(body, lang, depth + 1, out, ctx);
      if (lang !== 'python') push('}');
    } else if (k === 'each') {
      const [, v, vtype, coll, body] = st;
      const c = tx(coll, lang);
      if (lang === 'python') push(`for ${v} in ${c}:`, mark);
      else if (lang === 'js') push(`for (const ${v} of ${c}) {`, mark);
      else if (lang === 'java') push(vtype === 'char' ? `for (char ${v} : ${c}.toCharArray()) {` : `for (int ${v} : ${c}) {`, mark);
      else push(`for (${vtype} ${v} : ${c}) {`, mark);
      renderBlock(body, lang, depth + 1, out, ctx);
      if (lang !== 'python') push('}');
    } else if (k === 'while') {
      const c = tx(st[1], lang);
      push(lang === 'python' ? `while ${c}:` : `while (${c}) {`, mark);
      renderBlock(st[2], lang, depth + 1, out, ctx);
      if (lang !== 'python') push('}');
    } else if (k === 'if') {
      let node = st; let first = true;
      for (;;) {
        const c = tx(node[1], lang);
        if (lang === 'python') push(`${first ? 'if' : 'elif'} ${c}:`, first ? mark : node.mark);
        else push(`${first ? '' : '} else '}if (${c}) {`, first ? mark : node.mark);
        renderBlock(node[2], lang, depth + 1, out, ctx);
        first = false;
        const els = node[3];
        if (els && els.length === 1 && els[0][0] === 'if') { node = els[0]; continue; }
        if (els && els.length) {
          push(lang === 'python' ? 'else:' : '} else {');
          renderBlock(els, lang, depth + 1, out, ctx);
        }
        if (lang !== 'python') push('}');
        break;
      }
    } else throw new Error(`unknown statement ${k}`);
  }
  return out;
}

const mark = (stmt, name) => Object.assign(stmt, { mark: name });
const variants = (v, name) => ({ variants: v, mark: name });

// ---------------------------------------------------------------- functions and programs
function renderFunction(fn, lang, version = 'default') {
  const out = [];
  const ps = fn.params.map(([n, t]) => (lang === 'python' || lang === 'js' ? n : `${typeName(t, lang)} ${n}`)).join(', ');
  const name = fname(fn.name, lang);
  if (lang === 'python') out.push({ text: `def ${name}(${ps}):` });
  else if (lang === 'js') out.push({ text: `function ${name}(${ps}) {` });
  else if (lang === 'java') out.push({ text: `static ${fn.ret === 'void' ? 'void' : typeName(fn.ret, lang)} ${name}(${ps}) {` });
  else out.push({ text: `${fn.ret === 'void' ? 'void' : typeName(fn.ret, lang)} ${name}(${ps}) {` });
  if (lang === 'python' && fn.globals?.length) out.push({ text: `${IND}global ${fn.globals.join(', ')}` });
  renderBlock(fn.body, lang, 1, out, { version });
  if (lang !== 'python') out.push({ text: '}' });
  return out;
}

const usesJavaUtil = (text) => /\b(Map|HashMap|ArrayDeque|Deque|ArrayList|List)\b/.test(text);

// A complete runnable program: globals, functions, then the main body.
function renderProgram(prog, lang, version = 'default') {
  const fns = (prog.functions || []).map((f) => renderFunction(f, lang, version));
  const main = renderBlock(prog.main, lang, lang === 'python' || lang === 'js' ? 0 : lang === 'java' ? 2 : 1, [], { version });
  const globals = (prog.globals || []).map(([n, t, e]) => {
    if (lang === 'java') return `static ${typeName(t, 'java')} ${n} = ${tx(e, 'java')};`;
    return decl(n, t, e, lang);
  });
  const lines = [];
  const add = (l) => lines.push(typeof l === 'string' ? l : l.text);
  if (lang === 'python' || lang === 'js') {
    globals.forEach(add); if (globals.length) add('');
    fns.forEach((f) => { f.forEach(add); add(''); });
    main.forEach(add);
  } else if (lang === 'cpp') {
    add('#include <bits/stdc++.h>'); add('using namespace std;'); add('');
    globals.forEach(add); if (globals.length) add('');
    fns.forEach((f) => { f.forEach(add); add(''); });
    add('int main() {'); main.forEach(add); add('    return 0;'); add('}');
  } else {
    const body = [];
    globals.forEach((g) => body.push(`    ${g}`)); if (globals.length) body.push('');
    fns.forEach((f) => { f.forEach((l) => body.push(`    ${l.text}`)); body.push(''); });
    body.push('    public static void main(String[] args) {'); main.forEach((l) => body.push(l.text)); body.push('    }');
    const text = body.join('\n');
    if (usesJavaUtil(text)) { add('import java.util.*;'); add(''); }
    add('public class Main {'); body.forEach(add); add('}');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- running JavaScript
// Runs a rendered JS program and returns what it printed.
function runJsProgram(code) {
  const printed = [];
  const fakeConsole = { log: (...a) => printed.push(a.map((x) => String(x)).join(' ')) };
  new Function('console', code)(fakeConsole); // eslint-disable-line no-new-func
  return printed.join('\n');
}
// Turns a rendered JS function into a callable.
function jsFunction(fn, version = 'default') {
  const code = renderFunction(fn, 'js', version).map((l) => l.text).join('\n');
  return new Function(`${code}\nreturn ${camel(fn.name)};`)(); // eslint-disable-line no-new-func
}

// ---------------------------------------------------------------- harness for cross-language runs
function literal(v, type, lang) {
  if (type === 'int[]') return tx(`arr(${v.join(', ')})`, lang).replace(/^\{/, lang === 'cpp' ? 'vector<int>{' : '{');
  if (type === 'str') return JSON.stringify(v);
  return String(v);
}
// A program that calls fn on each argument list and prints one result per line.
function renderHarness(fn, calls, lang, version = 'default') {
  const callExpr = (args) => `${fname(fn.name, lang)}(${args.map((a, i) => literal(a, fn.params[i][1], lang)).join(', ')})`;
  const fnText = renderFunction(fn, lang, version).map((l) => l.text);
  if (lang === 'python') return [...fnText, '', ...calls.map((a) => `print(${callExpr(a)})`)].join('\n');
  if (lang === 'js') return [...fnText, '', ...calls.map((a) => `console.log(${callExpr(a)});`)].join('\n');
  if (lang === 'cpp') return ['#include <bits/stdc++.h>', 'using namespace std;', '', ...fnText, '', 'int main() {', '    cout << boolalpha;', ...calls.map((a) => `    cout << ${callExpr(a)} << endl;`), '    return 0;', '}'].join('\n');
  const body = [...fnText.map((l) => `    ${l}`), '', '    public static void main(String[] args) {', ...calls.map((a) => `        System.out.println(${callExpr(a)});`), '    }'];
  return [...(usesJavaUtil(body.join('\n')) ? ['import java.util.*;', ''] : []), 'public class Main {', ...body, '}'].join('\n');
}

// Line numbers for display, and the numbered line of a mark.
function numbered(lines) { const w = String(lines.length).length; return lines.map((l, i) => `${String(i + 1).padStart(w)}  ${l.text}`).join('\n'); }
function markedLine(lines, name) { const i = lines.findIndex((l) => l.mark === name); return i < 0 ? null : { number: i + 1, text: lines[i].text.trim() }; }

module.exports = {
  LANGS, LANG_NAMES, tx, renderBlock, renderFunction, renderProgram, renderHarness, runJsProgram, jsFunction,
  numbered, markedLine, mark, variants, camel, fname,
};
