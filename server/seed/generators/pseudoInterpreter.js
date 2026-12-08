// A small interpreter for the exam-style pseudocode used in the questions.
// It exists only to verify answers: it runs the exact text a student sees,
// so a mismatch between the displayed code and the intended answer is
// caught. It translates the pseudocode to JavaScript and runs that.
//
// Supported: Integer declarations (incl. arrays {..}), assignment,
// for (i = a to b) / for (i = a down to b), while, if / else if / else,
// continue, break, Print a, b, Function f(Integer n) ... return,
// swap(x, y), operators + - * / (integer division) mod & | ^ << >>
// == != < <= > >= and or not, and calls / array indexing.

function tokenize(src) {
  const re = /\s*(\d+|[A-Za-z_]\w*|<<|>>|==|!=|<=|>=|[-+*/&|^<>()[\],{}=])/y;
  const out = [];
  let m;
  re.lastIndex = 0;
  while (re.lastIndex < src.length) {
    const before = re.lastIndex;
    m = re.exec(src);
    if (!m) { if (/^\s*$/.test(src.slice(before))) break; throw new Error(`cannot read "${src.slice(before)}"`); }
    out.push(m[1]);
  }
  return out;
}

// Precedence climbing, lowest to highest.
const BINARY = [
  ['or'], ['and'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '<=', '>', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', 'mod'],
];

function compileExpr(src) {
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  const take = (t) => { if (t && toks[i] !== t) throw new Error(`expected ${t} in "${src}"`); return toks[i++]; };

  function primary() {
    const t = take();
    if (t === '(') { const e = level(0); take(')'); return `(${e})`; }
    if (t === '-') return `(-${primary()})`;
    if (t === 'not') return `(!${primary()})`;
    if (/^\d+$/.test(t)) return t;
    if (/^[A-Za-z_]\w*$/.test(t)) {
      let e = `v_${t}`;
      for (;;) {
        if (peek() === '(') {
          take('('); const args = [];
          if (peek() !== ')') { args.push(level(0)); while (peek() === ',') { take(','); args.push(level(0)); } }
          take(')'); e = `${e}(${args.join(', ')})`;
        } else if (peek() === '[') {
          take('['); const idx = level(0); take(']'); e = `${e}[${idx}]`;
        } else break;
      }
      return e;
    }
    throw new Error(`unexpected "${t}" in "${src}"`);
  }

  function level(n) {
    if (n === BINARY.length) return primary();
    let left = level(n + 1);
    while (BINARY[n].includes(peek())) {
      const op = take(); const right = level(n + 1);
      if (op === '/') left = `__idiv(${left}, ${right})`;
      else if (op === 'mod') left = `__mod(${left}, ${right})`;
      else if (op === 'and') left = `(${left} && ${right})`;
      else if (op === 'or') left = `(${left} || ${right})`;
      else if (op === '==') left = `(${left} === ${right})`;
      else if (op === '!=') left = `(${left} !== ${right})`;
      else left = `(${left} ${op} ${right})`;
    }
    return left;
  }

  const out = level(0);
  if (i !== toks.length) throw new Error(`leftover "${toks.slice(i).join(' ')}" in "${src}"`);
  return out;
}

function compileLine(line) {
  const s = line.trim();
  let m;
  if (!s) return '';
  if (s === 'else') return '} else {';
  if (s === 'continue' || s === 'break') return `${s};`;
  if ((m = s.match(/^else if \((.*)\)$/))) return `} else if (${compileExpr(m[1])}) {`;
  if ((m = s.match(/^if \((.*)\)$/))) return `if (${compileExpr(m[1])}) {`;
  if ((m = s.match(/^while \((.*)\)$/))) return `while (${compileExpr(m[1])}) { if (++__steps > 1e6) throw new Error('loop limit');`;
  if ((m = s.match(/^for \((\w+) = (.+) down to (.+)\)$/))) return `for (var v_${m[1]} = ${compileExpr(m[2])}; v_${m[1]} >= ${compileExpr(m[3])}; v_${m[1]}--) {`;
  if ((m = s.match(/^for \((\w+) = (.+) to (.+)\)$/))) return `for (var v_${m[1]} = ${compileExpr(m[2])}; v_${m[1]} <= ${compileExpr(m[3])}; v_${m[1]}++) {`;
  if ((m = s.match(/^Function (\w+)\((.*)\)$/))) {
    const params = m[2].split(',').map((p) => p.trim().split(/\s+/).pop()).filter(Boolean).map((p) => `v_${p}`);
    return `function v_${m[1]}(${params.join(', ')}) {`;
  }
  if ((m = s.match(/^return (.+)$/))) return `return ${compileExpr(m[1])};`;
  if ((m = s.match(/^Print (.+)$/))) return `__out.push([${splitTop(m[1]).map(compileExpr).join(', ')}].join(' '));`;
  if ((m = s.match(/^swap\((.+)\)$/))) {
    const [a, b] = splitTop(m[1]).map(compileExpr);
    return `{ const __t = ${a}; ${a} = ${b}; ${b} = __t; }`;
  }
  if ((m = s.match(/^Integer (\w+)\[\] = \{(.*)\}$/))) return `var v_${m[1]} = [${splitTop(m[2]).map(compileExpr).join(', ')}];`;
  if ((m = s.match(/^Integer (.+)$/))) {
    return splitTop(m[1]).map((d) => {
      const [name, val] = d.split('=').map((x) => x.trim());
      return `var v_${name} = ${val !== undefined ? compileExpr(val) : 0};`;
    }).join(' ');
  }
  if ((m = s.match(/^([\w[\] +\-*]+?) = (.+)$/))) return `${compileExpr(m[1])} = ${compileExpr(m[2])};`;
  throw new Error(`cannot compile line: "${s}"`);
}

// Split on commas that are not inside brackets.
function splitTop(s) {
  const parts = []; let depth = 0, cur = '';
  for (const c of s) {
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) depth--;
    if (c === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += c;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter((p) => p.length);
}

// Pseudocode integer division truncates toward zero, like C and Java.
const HELPERS = `
  function __idiv(a, b) { if (b === 0) throw new Error('division by zero'); return Math.trunc(a / b); }
  function __mod(a, b) { if (b === 0) throw new Error('mod by zero'); return a % b; }
`;

// Exam pseudocode marks blocks by indentation; "end for", "end while" and
// "End Function" are often written but not always, and "end if" is usually
// left out. So blocks are opened by if/else/for/while/Function lines and
// closed when the indentation drops back; explicit "end ..." lines just
// close their block if it is still open.
const OPENS = /^(if |else if |else$|for |while |Function )/;

function compileProgram(code) {
  const out = [];
  const open = []; // indents of currently open blocks
  const lines = code.split('\n').filter((l) => l.trim());
  for (const raw of lines) {
    const indent = raw.length - raw.trimStart().length;
    const s = raw.trim();
    const isEnd = /^end (for|while|if|function)$/i.test(s);
    const isElse = /^else( if \(.*\))?$/.test(s);

    if (isEnd) {
      // Close everything nested deeper than this end line, then its own block.
      while (open.length && open[open.length - 1] > indent) { out.push('}'); open.pop(); }
      if (open.length && open[open.length - 1] === indent) { out.push('}'); open.pop(); }
      continue;
    }
    // Close blocks whose body has ended (indentation back at or above their header).
    while (open.length && open[open.length - 1] > indent) { out.push('}'); open.pop(); }
    if (!isElse) while (open.length && open[open.length - 1] === indent) { out.push('}'); open.pop(); }

    if (isElse) {
      // "else" closes the if-body at the same indent and opens a new body.
      if (!open.length || open[open.length - 1] !== indent) throw new Error(`else without if: "${s}"`);
      open.pop();
      out.push(compileLine(s));
      open.push(indent);
      continue;
    }
    out.push(compileLine(s));
    if (OPENS.test(s)) open.push(indent);
  }
  while (open.length) { out.push('}'); open.pop(); }
  return out.join('\n');
}

function runPseudocode(code) {
  const js = compileProgram(code);
  const fn = new Function(`'use strict'; const __out = []; let __steps = 0; ${HELPERS}\n${js}\n return __out.join('\\n');`);
  return fn();
}

// Questions are "What is printed?" + blank line + code.
function runQuestion(questionText) {
  const i = questionText.indexOf('\n\n');
  return runPseudocode(i >= 0 ? questionText.slice(i + 2) : questionText);
}

module.exports = { runPseudocode, runQuestion, compileExpr, compileProgram };
