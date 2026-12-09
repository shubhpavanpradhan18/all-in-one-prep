// Business Skills number questions: business maths, data interpretation
// tables and Excel formulas, as asked in non-technical and analyst tests.
//
// generate(r) computes the answer directly. check(p) recomputes it another
// way: business maths re-derives from the definitions step by step, tables
// are recomputed from the rendered rows, and Excel formulas are run through
// a small formula evaluator that reads the printed grid.

const { fmt, near } = require('./lib');

const TAGS = ['TCS', 'Infosys', 'Accenture', 'Cognizant', 'Capgemini', 'Wipro'];
const inr = (n) => `₹${Number(fmt(n)).toLocaleString('en-IN')}`;
const pick = (r, list) => list[r.int(0, list.length - 1)];

// ---------------------------------------------------------------- tables
// A text table with aligned columns; rows are arrays of cells.
function table(header, rows) {
  const all = [header, ...rows].map((row) => row.map(String));
  const widths = header.map((_, c) => Math.max(...all.map((row) => row[c].length)));
  const line = (row) => row.map((cell, c) => (/^-?[\d,.]+$/.test(cell) ? cell.padStart(widths[c]) : cell.padEnd(widths[c]))).join('   ').trimEnd();
  return [line(all[0]), widths.map((w) => '-'.repeat(w)).join('   '), ...all.slice(1).map(line)].join('\n');
}
// Reads a rendered table back into numbers, so checks use what students see.
function readTable(text) {
  const lines = text.split('\n').filter((l) => l.trim() && !/^-+(\s+-+)*$/.test(l.trim()));
  const header = lines[0].trim().split(/\s{3,}/);
  const rows = lines.slice(1).map((l) => l.trim().split(/\s{3,}/));
  return { header, rows };
}

const PRODUCTS = ['Laptops', 'Phones', 'Tablets', 'Watches', 'Earbuds', 'Cameras', 'Printers', 'Monitors'];
const REGIONS = ['North', 'South', 'East', 'West'];
const PEOPLE = ['Asha', 'Ravi', 'Meena', 'Karan', 'Divya', 'Imran', 'Neha', 'Arjun', 'Sara', 'Vikram'];

const templates = [
  {
    id: 'biz-margin', topic: 'Business Maths', companyTier: 'A',
    generate(r) {
      // Pick a margin that gives whole numbers: price is a multiple of 20.
      const price = r.int(5, 60) * 20, marginPct = pick(r, [10, 15, 20, 25, 30, 40]);
      const cost = price * (1 - marginPct / 100);
      const markup = ((price - cost) / cost) * 100;
      return {
        p: { price, cost },
        text: `A shop buys a product for ${inr(cost)} and sells it for ${inr(price)}. What is its profit margin (profit as a percentage of the selling price)?`,
        answer: `${fmt(marginPct)}%`,
        distractors: [`${fmt(markup)}%`, `${fmt(100 - marginPct)}%`, `${fmt(marginPct / 2)}%`, `${fmt(marginPct + 5)}%`],
        fallback: (i) => `${fmt(marginPct + i)}%`,
        explanation: `Profit = ${inr(price)} − ${inr(cost)} = ${inr(price - cost)}. Margin is profit ÷ selling price = ${fmt(marginPct)}%. Dividing by the cost instead gives the markup, ${fmt(markup)}%, a common mix-up.`,
      };
    },
    check: ({ price, cost }) => { const profit = price - cost; return `${fmt((profit * 100) / price)}%`; },
  },
  {
    id: 'biz-break-even', topic: 'Business Maths', companyTier: 'B',
    generate(r) {
      const v = r.int(2, 20) * 10, gap = r.int(1, 12) * 10, p = v + gap, fixed = r.int(10, 200) * 1000;
      const units = Math.ceil(fixed / gap);
      return {
        p: { fixed, p, v },
        text: `A small business has fixed costs of ${inr(fixed)} a month. Each unit sells for ${inr(p)} and costs ${inr(v)} to make. How many units must it sell in a month to break even?`,
        answer: num(units),
        distractors: [Math.ceil(fixed / p), Math.ceil(fixed / v), Math.floor(fixed / gap) === units ? units + 1 : Math.floor(fixed / gap), units * 2].map(num),
        fallback: (i) => num(units + i),
        explanation: `Each unit adds ${inr(p)} − ${inr(v)} = ${inr(gap)} towards fixed costs (its contribution). ${inr(fixed)} ÷ ${inr(gap)} = ${fmt(fixed / gap)}, so ${num(units)} units${fixed % gap ? ', rounding up since a part unit can\'t be sold' : ''}.`,
      };
    },
    // Count units one at a time until contribution covers the fixed costs.
    check: ({ fixed, p, v }) => { let n = 0, covered = 0; while (covered < fixed) { covered += p - v; n++; } return num(n); },
  },
  {
    id: 'biz-roi', topic: 'Business Maths', companyTier: 'A',
    generate(r) {
      const cost = r.int(2, 40) * 5000, roi = pick(r, [5, 10, 12, 15, 20, 25, 40, 50, -10, -20]);
      const back = cost * (1 + roi / 100);
      return {
        p: { cost, back },
        text: `A company spends ${inr(cost)} on a marketing campaign that brings in ${inr(back)} of extra profit. What is the return on investment (ROI)?`,
        answer: `${fmt(roi)}%`,
        distractors: [`${fmt((back / cost) * 100)}%`, `${fmt(-roi)}%`, `${fmt(((back - cost) / back) * 100)}%`, `${fmt(roi * 2)}%`],
        fallback: (i) => `${fmt(roi + i)}%`,
        explanation: `ROI = (gain − cost) ÷ cost = (${inr(back)} − ${inr(cost)}) ÷ ${inr(cost)} = ${fmt(roi)}%.${roi < 0 ? ' A negative ROI means the campaign lost money.' : ''}`,
      };
    },
    check: ({ cost, back }) => `${fmt(((back - cost) / cost) * 100)}%`,
  },
  {
    id: 'biz-cagr', topic: 'Business Maths', companyTier: 'C',
    generate(r) {
      const rate = pick(r, [10, 20, 25, 50]), years = pick(r, [2, 3]), start = r.int(1, 9) * (rate === 25 ? 64 : 100);
      const end = start * (1 + rate / 100) ** years;
      const simple = ((end - start) / start) * 100 / years;
      return {
        p: { start, end, years },
        text: `A company's revenue grew from ${inr(start)} crore to ${inr(end)} crore over ${years} years. What is its compound annual growth rate (CAGR)?`,
        answer: `${rate}%`,
        distractors: [`${fmt(simple)}%`, `${fmt(((end - start) / start) * 100)}%`, `${rate + 5}%`, `${rate - 5}%`],
        fallback: (i) => `${rate + i}%`,
        explanation: `CAGR is the steady yearly rate that turns the start value into the end value: (${fmt(end)} ÷ ${start})^(1/${years}) − 1 = ${rate}%. Dividing total growth by the years (${fmt(simple)}%) ignores compounding.`,
      };
    },
    // Try every whole-number rate and keep the one that reproduces the end value.
    check: ({ start, end, years }) => { for (let rate = 1; rate <= 200; rate++) if (Math.abs(start * (1 + rate / 100) ** years - end) < 1e-6) return `${rate}%`; return 'none'; },
  },
  {
    id: 'biz-gst', topic: 'Business Maths', companyTier: 'B',
    generate(r) {
      const rate = pick(r, [5, 12, 18, 28]), mode = pick(r, ['add', 'remove']);
      const base = r.int(2, 200) * 50;
      const total = base * (1 + rate / 100);
      if (mode === 'add') {
        return {
          p: { mode, rate, value: base },
          text: `A service costs ${inr(base)} before GST. GST is ${rate}%. What does the customer pay in total?`,
          answer: inr(total),
          distractors: [inr(base * (rate / 100)), inr(base * (1 - rate / 100)), inr(base + rate), inr(total + base * 0.01)],
          explanation: `GST is added on top: ${inr(base)} × ${rate}% = ${inr(base * rate / 100)}, so the total is ${inr(total)}.`,
        };
      }
      return {
        p: { mode, rate, value: total },
        text: `An invoice total of ${inr(total)} includes ${rate}% GST. What is the price before GST?`,
        answer: inr(base),
        distractors: [inr(total * (1 - rate / 100)), inr(total - rate), inr(total / (1 + rate / 1000)), inr(base * 0.9)],
        explanation: `The total is the base price × ${1 + rate / 100}. So base = ${inr(total)} ÷ ${1 + rate / 100} = ${inr(base)}. Taking ${rate}% off the total is a common mistake: the tax was charged on the smaller base, not on the total.`,
      };
    },
    check: ({ mode, rate, value }) => (mode === 'add' ? inr(value + (value * rate) / 100) : inr((value * 100) / (100 + rate))),
  },
  {
    id: 'biz-discount', topic: 'Business Maths', companyTier: 'A',
    generate(r) {
      const mrp = r.int(4, 80) * 100, d1 = pick(r, [10, 20, 25, 30, 40, 50]), d2 = pick(r, [5, 10, 20]);
      const final = mrp * (1 - d1 / 100) * (1 - d2 / 100);
      const effective = 100 - (final / mrp) * 100;
      return {
        p: { mrp, d1, d2 },
        text: `A sale offers ${d1}% off the MRP of ${inr(mrp)}, plus an extra ${d2}% off the sale price at checkout. What is the final price, and what is the total discount?`,
        answer: `${inr(final)} (${fmt(effective)}% off)`,
        distractors: [`${inr(mrp * (1 - (d1 + d2) / 100))} (${d1 + d2}% off)`, `${inr(mrp * (1 - d1 / 100))} (${d1}% off)`, `${inr(final)} (${d1 + d2}% off)`, `${inr(mrp * (1 - d2 / 100))} (${d2}% off)`],
        explanation: `After ${d1}% off: ${inr(mrp * (1 - d1 / 100))}. The extra ${d2}% applies to that, giving ${inr(final)}. Successive discounts don't add up: the total is ${fmt(effective)}%, not ${d1 + d2}%.`,
      };
    },
    check: ({ mrp, d1, d2 }) => { let p = mrp; p -= (p * d1) / 100; p -= (p * d2) / 100; return `${inr(p)} (${fmt(((mrp - p) / mrp) * 100)}% off)`; },
  },
  {
    id: 'di-sales-table', topic: 'Data Interpretation', companyTier: 'B',
    generate(r) {
      const products = r.shuffle(PRODUCTS).slice(0, 4);
      const data = products.map(() => [r.int(8, 60) * 10, r.int(8, 60) * 10, r.int(8, 60) * 10]);
      const t = table(['Product', 'Q1', 'Q2', 'Q3'], products.map((pName, i) => [pName, ...data[i]]));
      const kind = pick(r, ['total', 'growth', 'top', 'share', 'average']);
      const i = r.int(0, 3);
      const totals = data.map((row) => row.reduce((a, b) => a + b, 0));
      let question, answer, distractors, explanation;
      if (kind === 'total') {
        question = `What were the total ${products[i]} sales over the three quarters?`;
        answer = num(totals[i]);
        distractors = [num(totals[i] - data[i][2]), num(totals[(i + 1) % 4]), num(Math.round(totals[i] / 3)), num(totals[i] + 10)];
        explanation = `${data[i].join(' + ')} = ${num(totals[i])} units.`;
      } else if (kind === 'growth') {
        const g = ((data[i][2] - data[i][1]) / data[i][1]) * 100;
        question = `By what percentage did ${products[i]} sales change from Q2 to Q3?`;
        answer = `${g >= 0 ? '+' : ''}${fmt(g, 1)}%`;
        const alt = ((data[i][2] - data[i][1]) / data[i][2]) * 100;
        distractors = [`${alt >= 0 ? '+' : ''}${fmt(alt, 1)}%`, `${g >= 0 ? '-' : '+'}${fmt(Math.abs(g), 1)}%`, `${fmt(data[i][2] - data[i][1])}%`, `${g >= 0 ? '+' : ''}${fmt(((data[i][2] - data[i][0]) / data[i][0]) * 100, 1)}%`];
        explanation = `Change ÷ starting value: (${data[i][2]} − ${data[i][1]}) ÷ ${data[i][1]} = ${answer}. Always divide by the earlier quarter.`;
      } else if (kind === 'top') {
        const best = totals.indexOf(Math.max(...totals));
        if (totals.filter((x) => x === totals[best]).length > 1) return this.generate(r);
        const q3best = data.map((row) => row[2]).indexOf(Math.max(...data.map((row) => row[2])));
        question = 'Which product sold the most units over all three quarters?';
        answer = products[best];
        distractors = [products[q3best], ...products.filter((x) => x !== products[best])];
        explanation = `Totals: ${products.map((pName, k) => `${pName} ${totals[k]}`).join(', ')}. ${products[best]} is highest.`;
      } else if (kind === 'share') {
        const q = r.int(0, 2), colTotal = data.reduce((a, row) => a + row[q], 0);
        const s = (data[i][q] / colTotal) * 100;
        question = `What share of all Q${q + 1} sales came from ${products[i]}? (to one decimal place)`;
        answer = `${fmt(s, 1)}%`;
        distractors = [`${fmt((data[i][q] / totals[i]) * 100, 1)}%`, `${fmt(25, 1)}%`, `${fmt(s + 2.5, 1)}%`, `${fmt(Math.max(0.1, s - 2.5), 1)}%`];
        explanation = `${products[i]} sold ${data[i][q]} of the ${num(colTotal)} units sold in Q${q + 1}: ${data[i][q]} ÷ ${num(colTotal)} = ${fmt(s, 1)}%.`;
      } else {
        const q = r.int(0, 2), colTotal = data.reduce((a, row) => a + row[q], 0);
        question = `What were the average sales per product in Q${q + 1}?`;
        answer = fmt(colTotal / 4, 1);
        distractors = [fmt(colTotal / 3, 1), fmt(colTotal, 1), fmt(totals[i] / 3, 1), fmt(colTotal / 4 + 10, 1)];
        explanation = `Q${q + 1} total = ${num(colTotal)} units across 4 products, so the average is ${fmt(colTotal / 4, 1)}.`;
      }
      return {
        p: { t, kind, product: products[i], q: question },
        text: `The table shows units sold by quarter.\n\n${t}\n\n${question}`,
        answer, distractors, explanation, fallback: near(Number(String(answer).replace(/[^\d.-]/g, '')) || 1, 1),
      };
    },
    // Recompute from the printed table and the question's wording.
    check: ({ t, kind, product, q }) => {
      const { rows } = readTable(t);
      const row = (name) => rows.find((x) => x[0] === name).slice(1).map(Number);
      const qNum = Number((q.match(/Q(\d)/) || [])[1]) - 1;
      const col = (k) => rows.reduce((a, x) => a + Number(x[k + 1]), 0);
      if (kind === 'total') return num(row(product).reduce((a, b) => a + b, 0));
      if (kind === 'growth') { const [, b, c] = row(product); const g = ((c - b) / b) * 100; return `${g >= 0 ? '+' : ''}${fmt(g, 1)}%`; }
      if (kind === 'top') { let best = null, bestV = -1; for (const x of rows) { const v = x.slice(1).reduce((a, b) => a + Number(b), 0); if (v > bestV) { bestV = v; best = x[0]; } } return best; }
      if (kind === 'share') return `${fmt((row(product)[qNum] / col(qNum)) * 100, 1)}%`;
      return fmt(col(qNum) / rows.length, 1);
    },
  },
  {
    id: 'di-ratio', topic: 'Data Interpretation', companyTier: 'C',
    generate(r) {
      const regions = r.shuffle(REGIONS).slice(0, 4);
      const rev = regions.map(() => r.int(20, 90) * 10), cost = rev.map((x) => x - r.int(2, 18) * 5);
      const t = table(['Region', 'Revenue (₹ lakh)', 'Cost (₹ lakh)'], regions.map((g, i) => [g, rev[i], cost[i]]));
      const margins = rev.map((x, i) => ((x - cost[i]) / x) * 100);
      const best = margins.indexOf(Math.max(...margins));
      if (margins.filter((m) => Math.abs(m - margins[best]) < 1e-9).length > 1) return this.generate(r);
      const mostProfit = rev.map((x, i) => x - cost[i]); const mp = mostProfit.indexOf(Math.max(...mostProfit));
      const mostRev = rev.indexOf(Math.max(...rev));
      return {
        p: { t },
        text: `The table shows revenue and cost for four regions.\n\n${t}\n\nWhich region has the highest profit margin (profit as a percentage of revenue)?`,
        answer: regions[best],
        distractors: [regions[mp], regions[mostRev], ...regions.filter((g) => g !== regions[best])],
        explanation: `Margins: ${regions.map((g, i) => `${g} ${fmt(margins[i], 1)}%`).join(', ')}. ${regions[best]} keeps the largest share of its revenue as profit, even if another region makes more profit in rupees.`,
      };
    },
    check: ({ t }) => { const { rows } = readTable(t); let best = null, bv = -Infinity; for (const [g, rv, c] of rows) { const m = (Number(rv) - Number(c)) / Number(rv); if (m > bv) { bv = m; best = g; } } return best; },
  },
  {
    id: 'excel-formula', topic: 'Excel Formulas', companyTier: 'B',
    generate(r) {
      const people = r.shuffle(PEOPLE).slice(0, 6);
      const rows = people.map((name) => [name, pick(r, REGIONS.slice(0, 3)), r.int(20, 95) * 10]);
      const grid = table(['', 'A', 'B', 'C'], [[1, 'Name', 'Region', 'Sales'], ...rows.map((row, i) => [i + 2, ...row])]);
      const region = rows[r.int(0, 5)][1], who = rows[r.int(0, 5)][0], threshold = r.int(3, 8) * 100;
      const kind = pick(r, ['sumif', 'countif', 'average', 'vlookup', 'if', 'maxmin', 'countifs']);
      const sales = rows.map((x) => x[2]);
      let formula, answer, distractors, explanation;
      if (kind === 'sumif') {
        formula = `=SUMIF(B2:B7, "${region}", C2:C7)`;
        const v = rows.filter((x) => x[1] === region).reduce((a, x) => a + x[2], 0);
        answer = String(v); distractors = [String(sales.reduce((a, b) => a + b, 0)), String(rows.filter((x) => x[1] === region).length), String(v + 100)];
        explanation = `SUMIF adds C values on rows where B is "${region}": ${rows.filter((x) => x[1] === region).map((x) => x[2]).join(' + ')} = ${v}.`;
      } else if (kind === 'countif') {
        formula = `=COUNTIF(C2:C7, ">${threshold}")`;
        const v = sales.filter((x) => x > threshold).length;
        answer = String(v); distractors = [String(sales.filter((x) => x >= threshold).length === v ? v + 1 : sales.filter((x) => x >= threshold).length), String(6 - v), String(sales.filter((x) => x > threshold).reduce((a, b) => a + b, 0))];
        explanation = `COUNTIF counts cells in C2:C7 greater than ${threshold}: ${sales.filter((x) => x > threshold).join(', ') || 'none'}, so ${v}.`;
      } else if (kind === 'average') {
        formula = '=AVERAGE(C2:C5)';
        const v = sales.slice(0, 4).reduce((a, b) => a + b, 0) / 4;
        answer = fmt(v); distractors = [fmt(sales.reduce((a, b) => a + b, 0) / 6), fmt(sales.slice(0, 4).reduce((a, b) => a + b, 0) / 3), fmt(v + 5)];
        explanation = `C2:C5 is four cells: ${sales.slice(0, 4).join(' + ')} = ${sales.slice(0, 4).reduce((a, b) => a + b, 0)}, divided by 4 = ${fmt(v)}.`;
      } else if (kind === 'vlookup') {
        formula = `=VLOOKUP("${who}", A2:C7, 3, FALSE)`;
        const row = rows.find((x) => x[0] === who);
        answer = String(row[2]); distractors = [row[1], String(rows[(rows.indexOf(row) + 1) % 6][2]), '#N/A'];
        explanation = `VLOOKUP finds "${who}" in the first column of A2:C7 and returns the 3rd column of that row (Sales): ${row[2]}. FALSE means an exact match.`;
      } else if (kind === 'if') {
        const i = r.int(2, 7);
        formula = `=IF(C${i}>=${threshold}, "Bonus", "No bonus")`;
        answer = sales[i - 2] >= threshold ? 'Bonus' : 'No bonus';
        distractors = [answer === 'Bonus' ? 'No bonus' : 'Bonus', 'TRUE', 'FALSE'];
        explanation = `C${i} is ${sales[i - 2]}, which is ${sales[i - 2] >= threshold ? '' : 'not '}at least ${threshold}, so IF returns "${answer}".`;
      } else if (kind === 'maxmin') {
        formula = '=MAX(C2:C7)-MIN(C2:C7)';
        const v = Math.max(...sales) - Math.min(...sales);
        answer = String(v); distractors = [String(Math.max(...sales)), String(Math.min(...sales)), String(Math.max(...sales) + Math.min(...sales))];
        explanation = `Highest sales ${Math.max(...sales)} minus lowest ${Math.min(...sales)} = ${v}.`;
      } else {
        formula = `=COUNTIFS(B2:B7, "${region}", C2:C7, ">=${threshold}")`;
        const v = rows.filter((x) => x[1] === region && x[2] >= threshold).length;
        answer = String(v); distractors = [String(rows.filter((x) => x[1] === region).length), String(sales.filter((x) => x >= threshold).length), String(v + 1)];
        explanation = `COUNTIFS needs both conditions on the same row: region "${region}" and sales of at least ${threshold}. ${v} row${v === 1 ? '' : 's'} match.`;
      }
      return {
        p: { grid, formula },
        text: `A sheet has this data.\n\n${grid}\n\nWhat does ${formula} return?`,
        answer, distractors, explanation, fallback: near(Number(answer) || 1, 10),
      };
    },
    check: ({ grid, formula }) => evaluateFormula(grid, formula),
  },
];

// ---------------------------------------------------------------- a tiny spreadsheet
// Enough of Excel to run the formulas above against the printed grid.
function evaluateFormula(gridText, formula) {
  const { rows } = readTable(gridText);
  const cells = {};
  for (const row of rows) { const r = row[0]; ['A', 'B', 'C'].forEach((col, k) => { const v = row[k + 1]; cells[`${col}${r}`] = /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v; }); }
  const range = (ref) => { const [, c1, r1, , r2] = /^([A-C])(\d+):([A-C])(\d+)$/.exec(ref.trim()); const out = []; for (let i = Number(r1); i <= Number(r2); i++) out.push(cells[`${c1}${i}`]); return out; };
  const rect = (ref) => { const [, c1, r1, c2, r2] = /^([A-C])(\d+):([A-C])(\d+)$/.exec(ref.trim()); const cols = ['A', 'B', 'C'].slice(c1.charCodeAt(0) - 65, c2.charCodeAt(0) - 64); const out = []; for (let i = Number(r1); i <= Number(r2); i++) out.push(cols.map((c) => cells[`${c}${i}`])); return out; };
  const crit = (c) => { const s = c.trim().replace(/^"|"$/g, ''); const m = /^(>=|<=|>|<|=)?(.*)$/.exec(s); const op = m[1] || '='; const v = /^-?\d+$/.test(m[2]) ? Number(m[2]) : m[2]; return (x) => ({ '>': x > v, '<': x < v, '>=': x >= v, '<=': x <= v, '=': x === v })[op]; };
  const args = (s) => s.split(',').map((x) => x.trim());
  let m;
  const f = formula.replace(/^=/, '');
  if ((m = /^SUMIF\((.*)\)$/.exec(f))) { const [a, c, s] = args(m[1]); const keys = range(a), vals = range(s), ok = crit(c); return String(keys.reduce((t, k, i) => (ok(k) ? t + vals[i] : t), 0)); }
  if ((m = /^COUNTIFS\((.*)\)$/.exec(f))) { const [a1, c1, a2, c2] = args(m[1]); const x = range(a1), y = range(a2), o1 = crit(c1), o2 = crit(c2); return String(x.filter((v, i) => o1(v) && o2(y[i])).length); }
  if ((m = /^COUNTIF\((.*)\)$/.exec(f))) { const [a, c] = args(m[1]); return String(range(a).filter(crit(c)).length); }
  if ((m = /^AVERAGE\((.*)\)$/.exec(f))) { const v = range(m[1]); return fmt(v.reduce((a, b) => a + b, 0) / v.length); }
  if ((m = /^VLOOKUP\((.*)\)$/.exec(f))) { const [key, ref, col] = args(m[1]); const k = key.replace(/^"|"$/g, ''); const hit = rect(ref).find((row) => row[0] === k); return hit ? String(hit[Number(col) - 1]) : '#N/A'; }
  if ((m = /^IF\((\w+)(>=|<=|>|<)(\d+), "([^"]+)", "([^"]+)"\)$/.exec(f.replace(/\s*(>=|<=|>|<)\s*/, '$1')))) { const v = cells[m[1]]; const ok = crit(`${m[2]}${m[3]}`)(v); return ok ? m[4] : m[5]; }
  if ((m = /^MAX\((.*)\)-MIN\((.*)\)$/.exec(f))) return String(Math.max(...range(m[1])) - Math.min(...range(m[2])));
  return `unsupported formula ${formula}`;
}

function num(n) { return Number(n).toLocaleString('en-IN'); }

module.exports = templates.map((t) => ({ ...t, module: 'business', companyTags: TAGS }));
module.exports.evaluateFormula = evaluateFormula;
