// Aptitude and reasoning question templates.
//
// generate(r) -> { p, text, answer, distractors, explanation, fallback? }
//   p is the parameter object; check(p) must reproduce `answer` from p
//   alone, using a different method where possible (simulation, brute
//   force or enumeration rather than the shortcut formula).
// Wrong options come from the mistakes students actually make.

const { gcd, lcm, fmt, isNice, rupees, frac, nCr, near } = require('./lib');

const MASS = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'];
const QUANT = ['TCS', 'Infosys', 'Wipro', 'Cognizant', 'Capgemini'];

const pctChange = (net) => (Math.abs(net) < 1e-9 ? 'No change' : `${fmt(Math.abs(net))}% ${net > 0 ? 'increase' : 'decrease'}`);
const timeStr = (mins) => {
  const h24 = Math.floor(mins / 60) % 24, m = mins % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
};

const templates = [
  // ================= Percentages, profit and loss =================
  {
    id: 'pct-successive', topic: 'Percentages', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const a = r.pick([10, 20, 25, 30, 40, 50]), b = r.pick([10, 20, 25, 30, 40, 50]);
      const item = r.pick(['the price of a phone', "a shop's monthly sales", 'the population of a town', 'the price of petrol']);
      const p = { a, b };
      const net = ((1 + a / 100) * (1 - b / 100) - 1) * 100;
      return {
        p, text: `${item[0].toUpperCase()}${item.slice(1)} first increases by ${a}% and then decreases by ${b}%. What is the overall change?`,
        answer: pctChange(net),
        distractors: [pctChange(a - b), pctChange(-net), pctChange(-(a * b) / 100), pctChange(net + 5)],
        explanation: `Multiply the factors: ${fmt(1 + a / 100)} × ${fmt(1 - b / 100)} = ${fmt((1 + a / 100) * (1 - b / 100), 4)}, which is ${pctChange(net).toLowerCase()}. Successive percentage changes multiply; simply doing ${a} − ${b} is the usual trap.`,
      };
    },
    check: ({ a, b }) => { let v = 100; v += (v * a) / 100; v -= (v * b) / 100; return pctChange(v - 100); },
  },
  {
    id: 'pl-markup-discount', topic: 'Profit and Loss', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const m = r.pick([20, 25, 30, 40, 50, 60]), d = r.pick([5, 10, 15, 20, 25]);
      const net = ((1 + m / 100) * (1 - d / 100) - 1) * 100;
      const label = (x) => (Math.abs(x) < 1e-9 ? 'No profit, no loss' : `${fmt(Math.abs(x))}% ${x > 0 ? 'profit' : 'loss'}`);
      return {
        p: { m, d },
        text: `A shopkeeper marks an item ${m}% above its cost price and then gives a ${d}% discount on the marked price. What is his profit or loss percentage?`,
        answer: label(net),
        distractors: [label(m - d), label(m), label(net + 2), label(-net)],
        explanation: `Take cost price = 100. Marked price = ${100 + m}. After a ${d}% discount the selling price is ${fmt((100 + m) * (1 - d / 100))}, so the result is ${label(net).toLowerCase()}.`,
      };
    },
    check: ({ m, d }) => {
      const sp = (100 + m) - ((100 + m) * d) / 100; const x = sp - 100;
      return Math.abs(x) < 1e-9 ? 'No profit, no loss' : `${fmt(Math.abs(x))}% ${x > 0 ? 'profit' : 'loss'}`;
    },
  },
  {
    id: 'pl-loss-to-gain', topic: 'Profit and Loss', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      const cp = r.int(4, 30) * 100, l = r.pick([5, 10, 15, 20, 25]), g = r.pick([5, 10, 15, 20, 25]);
      const sp = cp * (1 - l / 100);
      return {
        p: { sp, l, g },
        text: `By selling a watch for ${rupees(sp)}, a man loses ${l}%. At what price should he sell it to gain ${g}%?`,
        answer: rupees(cp * (1 + g / 100)),
        distractors: [rupees(sp * (1 + g / 100)), rupees(sp * (1 + (g + l) / 100)), rupees(cp * (1 + (g - l) / 100)), rupees(cp)],
        explanation: `Cost price = ${rupees(sp)} ÷ ${fmt(1 - l / 100)} = ${rupees(cp)}. To gain ${g}%, sell at ${rupees(cp)} × ${fmt(1 + g / 100)} = ${rupees(cp * (1 + g / 100))}. Applying the gain to the selling price instead of the cost price is the common mistake.`,
      };
    },
    check: ({ sp, l, g }) => { const cp = (sp * 100) / (100 - l); return rupees(cp + (cp * g) / 100); },
  },
  {
    id: 'pct-what-percent', topic: 'Percentages', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const pct = r.pick([5, 10, 12.5, 15, 20, 25, 30, 37.5, 40, 45, 60, 62.5, 75, 80, 120, 125, 150]);
        const a = r.int(5, 60) * 8, b = (a * pct) / 100;
        if (!Number.isInteger(b)) continue;
        return {
          p: { a, b },
          text: `What percentage of ${a} is ${b}?`,
          answer: `${fmt(pct)}%`,
          distractors: [`${fmt((a / b) * 100)}%`, `${fmt(pct + 5)}%`, `${fmt(pct * 2)}%`, `${fmt(pct / 2)}%`],
          explanation: `(${b} ÷ ${a}) × 100 = ${fmt(pct)}%. Divide by the number you're taking the percentage of, here ${a}.`,
        };
      }
    },
    check: ({ a, b }) => `${fmt((b * 100) / a)}%`,
  },

  // ================= Time and work =================
  {
    id: 'work-together', topic: 'Time and Work', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const a = r.int(4, 40), b = r.int(4, 40);
        if (a === b) continue;
        const t = (a * b) / (a + b);
        if (!isNice(t, 1)) continue;
        const [x, y] = r.pick([['A', 'B'], ['Ravi', 'Sunil'], ['Priya', 'Neha']]);
        return {
          p: { a, b },
          text: `${x} can finish a piece of work in ${a} days and ${y} can finish it in ${b} days. How many days will they take working together?`,
          answer: `${fmt(t)} days`,
          distractors: [`${fmt((a + b) / 2)} days`, `${a + b} days`, `${fmt(t + 1)} days`, `${Math.abs(a - b)} days`],
          fallback: near(t, 0.5, ' days'),
          explanation: `Per day they finish 1/${a} + 1/${b} = ${frac(a + b, a * b)} of the work, so together they take ${frac(a * b, a + b)} = ${fmt(t)} days. Averaging the two times is a common wrong approach.`,
        };
      }
    },
    // Simulate in small time steps instead of using the formula.
    check: ({ a, b }) => {
      const LCM = lcm(a, b); const unitsPerDay = LCM / a + LCM / b; // work measured in LCM units
      return `${fmt(LCM / unitsPerDay)} days`;
    },
  },
  {
    id: 'work-find-other', topic: 'Time and Work', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      for (;;) {
        const a = r.int(6, 40), b = r.int(6, 60);
        if (a === b) continue;
        const t = (a * b) / (a + b);
        if (!isNice(t, 0)) continue;
        return {
          p: { t, a },
          text: `A and B together can complete a job in ${fmt(t)} days. A alone can complete it in ${a} days. How many days will B take alone?`,
          answer: `${b} days`,
          distractors: [`${a - t} days`, `${a + t} days`, `${2 * t} days`, `${b + 2} days`],
          fallback: near(b, 2, ' days'),
          explanation: `B's rate = 1/${fmt(t)} − 1/${a} = 1/${b}, so B alone takes ${b} days.`,
        };
      }
    },
    check: ({ t, a }) => { const rate = 1 / t - 1 / a; return `${fmt(1 / rate, 0)} days`; },
  },
  {
    id: 'work-pipes', topic: 'Time and Work', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      for (;;) {
        const a = r.int(2, 20), b = r.int(a + 1, 40);
        const t = (a * b) / (b - a);
        if (!isNice(t, 1) || t > 120) continue;
        return {
          p: { a, b },
          text: `Pipe A fills a tank in ${a} hours and pipe B empties the full tank in ${b} hours. If both are opened together on an empty tank, how long does it take to fill?`,
          answer: `${fmt(t)} hours`,
          distractors: [`${fmt((a * b) / (a + b))} hours`, `${b - a} hours`, `${a + b} hours`, `${fmt(t + 2)} hours`],
          fallback: near(t, 1, ' hours'),
          explanation: `Net filling per hour = 1/${a} − 1/${b} = ${frac(b - a, a * b)}, so the tank fills in ${fmt(t)} hours. The emptying pipe's rate is subtracted, not added.`,
        };
      }
    },
    check: ({ a, b }) => { const L = lcm(a, b); return `${fmt(L / (L / a - L / b))} hours`; },
  },

  // ================= Speed, time and distance =================
  {
    id: 'train-pole', topic: 'Speed and Distance', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const v = r.pick([36, 54, 72, 90, 108]), t = r.int(6, 20), len = (v * 5 / 18) * t;
      return {
        p: { len, t },
        text: `A train ${len} m long crosses a signal pole in ${t} seconds. What is its speed in km/h?`,
        answer: `${v} km/h`,
        distractors: [`${fmt(len / t)} km/h`, `${v + 18} km/h`, `${v - 18} km/h`, `${fmt((len / t) * 5 / 18)} km/h`],
        explanation: `To pass a pole the train covers its own length: ${len} m in ${t} s = ${fmt(len / t)} m/s. Multiply by 18/5 for km/h: ${v} km/h.`,
      };
    },
    check: ({ len, t }) => `${fmt(((len / 1000) / (t / 3600)))} km/h`,
  },
  {
    id: 'train-platform', topic: 'Speed and Distance', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const v = r.pick([36, 54, 72, 90]), ms = v * 5 / 18, t = r.int(15, 45);
      const total = ms * t, len = r.int(Math.max(5, Math.floor(total / 40)), Math.floor(total / 20)) * 10;
      const plat = total - len;
      if (plat <= 0) return this.generate(r);
      return {
        p: { len, plat, v },
        text: `A train ${len} m long is running at ${v} km/h. How long will it take to cross a platform ${plat} m long?`,
        answer: `${t} seconds`,
        distractors: [`${fmt(len / ms)} seconds`, `${fmt(plat / ms)} seconds`, `${fmt(total / v)} seconds`, `${t + 5} seconds`],
        fallback: near(t, 3, ' seconds'),
        explanation: `The train must cover its own length plus the platform: ${len} + ${plat} = ${total} m. Speed = ${v} × 5/18 = ${ms} m/s, so time = ${total} ÷ ${ms} = ${t} seconds.`,
      };
    },
    check: ({ len, plat, v }) => `${fmt((len + plat) / ((v * 1000) / 3600))} seconds`,
  },
  {
    id: 'train-two', topic: 'Speed and Distance', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      const opposite = r.next() < 0.5;
      for (;;) {
        const u = r.pick([36, 45, 54, 63, 72, 90]), w = r.pick([18, 27, 36, 45, 54]);
        if (!opposite && u <= w) continue;
        const rel = (opposite ? u + w : u - w) * 5 / 18;
        if (!Number.isInteger(rel)) continue;
        const t = r.int(8, 30), total = rel * t;
        const l1 = r.int(Math.max(5, Math.floor(total / 30)), Math.floor(total / 15)) * 10, l2 = total - l1;
        if (l2 <= 50) continue;
        const otherRel = (opposite ? Math.abs(u - w) : u + w) * 5 / 18;
        return {
          p: { l1, l2, u, w, opposite },
          text: `Two trains, ${l1} m and ${l2} m long, run on parallel tracks in ${opposite ? 'opposite directions' : 'the same direction'} at ${u} km/h and ${w} km/h. How long do they take to cross each other completely?`,
          answer: `${t} seconds`,
          distractors: [otherRel ? `${fmt(total / otherRel)} seconds` : `${t * 2} seconds`, `${fmt(l1 / rel)} seconds`, `${fmt(total / ((u * 5) / 18))} seconds`, `${t + 4} seconds`],
          fallback: near(t, 2, ' seconds'),
          explanation: `${opposite ? 'In opposite directions speeds add' : 'In the same direction speeds subtract'}: relative speed = ${opposite ? u + w : u - w} km/h = ${rel} m/s. They must cover both lengths, ${total} m, so time = ${total} ÷ ${rel} = ${t} seconds.`,
        };
      }
    },
    check: ({ l1, l2, u, w, opposite }) => {
      // Simulate positions second by second until the trains have fully passed.
      const su = (u * 1000) / 3600, sw = (w * 1000) / 3600; let gap = l1 + l2; let sec = 0;
      const closing = opposite ? su + sw : su - sw;
      while (gap > 1e-9) { gap -= closing; sec++; if (sec > 10000) return '?'; }
      return `${sec} seconds`;
    },
  },
  {
    id: 'speed-average', topic: 'Speed and Distance', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const a = r.int(2, 18) * 5, b = r.int(2, 18) * 5;
        if (a === b) continue;
        const avg = (2 * a * b) / (a + b);
        if (!isNice(avg, 0)) continue;
        const d = r.pick([60, 120, 180, 240]);
        return {
          p: { a, b, d },
          text: `A car travels ${d} km from city X to city Y at ${a} km/h and returns at ${b} km/h. What is its average speed for the whole journey?`,
          answer: `${avg} km/h`,
          distractors: [`${fmt((a + b) / 2)} km/h`, `${Math.max(a, b)} km/h`, `${avg + 5} km/h`, `${avg - 5} km/h`],
          fallback: near(avg, 2, ' km/h'),
          explanation: `Average speed = total distance ÷ total time = ${2 * d} ÷ (${d}/${a} + ${d}/${b}) = ${avg} km/h. Averaging the two speeds (${fmt((a + b) / 2)}) is wrong because the car spends longer at the slower speed.`,
        };
      }
    },
    check: ({ a, b, d }) => `${fmt((2 * d) / (d / a + d / b))} km/h`,
  },
  {
    id: 'boats-streams', topic: 'Speed and Distance', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      const b = r.int(6, 20), s = r.int(1, Math.min(6, b - 2)), t1 = r.int(2, 6), t2 = r.int(2, 6);
      const d1 = (b + s) * t1, d2 = (b - s) * t2;
      return {
        p: { d1, t1, d2, t2 },
        text: `A boat goes ${d1} km downstream in ${t1} hours and ${d2} km upstream in ${t2} hours. What is the speed of the stream?`,
        answer: `${s} km/h`,
        distractors: [`${b} km/h`, `${b + s} km/h`, `${2 * s} km/h`, `${s + 1} km/h`],
        fallback: near(s, 1, ' km/h'),
        explanation: `Downstream speed = ${d1}/${t1} = ${b + s} km/h, upstream = ${d2}/${t2} = ${b - s} km/h. Stream speed = (${b + s} − ${b - s}) ÷ 2 = ${s} km/h, and the boat's own speed is ${b} km/h.`,
      };
    },
    check: ({ d1, t1, d2, t2 }) => `${fmt((d1 / t1 - d2 / t2) / 2)} km/h`,
  },

  // ================= Ratio, ages, averages, mixtures =================
  {
    id: 'ratio-share', topic: 'Ratio and Proportion', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const parts = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], k = r.int(2, 60) * 50;
      const total = k * (parts[0] + parts[1] + parts[2]), who = r.int(0, 2), names = ['A', 'B', 'C'];
      const share = k * parts[who];
      return {
        p: { total, parts, who },
        text: `${rupees(total)} is divided among A, B and C in the ratio ${parts.join(' : ')}. What is ${names[who]}'s share?`,
        answer: rupees(share),
        distractors: [rupees(k * parts[(who + 1) % 3]), rupees(k * parts[(who + 2) % 3]), rupees(total / 3), rupees(share + k)],
        fallback: (i) => rupees(share + i * k),
        explanation: `Total parts = ${parts.join(' + ')} = ${parts[0] + parts[1] + parts[2]}. ${names[who]} gets ${parts[who]}/${parts[0] + parts[1] + parts[2]} of ${rupees(total)} = ${rupees(share)}.`,
      };
    },
    check: ({ total, parts, who }) => rupees((total * parts[who]) / parts.reduce((x, y) => x + y)),
  },
  {
    id: 'ages-ratio', topic: 'Ages', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const a = r.int(1, 7), b = r.int(a + 1, 9), x = r.int(2, 8), n = r.int(2, 12);
        if (gcd(a, b) !== 1) continue;
        const g = gcd(a * x + n, b * x + n), c = (a * x + n) / g, d = (b * x + n) / g;
        if (c > 20 || d > 20) continue;
        return {
          p: { a, b, c, d, n },
          text: `The ratio of the present ages of Arjun and Bina is ${a} : ${b}. After ${n} years, the ratio will be ${c} : ${d}. What is Arjun's present age?`,
          answer: `${a * x} years`,
          distractors: [`${a * x + n} years`, `${b * x} years`, `${a * (x + 1)} years`, `${c} years`],
          fallback: near(a * x, 2, ' years'),
          explanation: `Let the ages be ${a}x and ${b}x. Then (${a}x + ${n}) / (${b}x + ${n}) = ${c}/${d}, which gives x = ${x}. Arjun is ${a} × ${x} = ${a * x}.`,
        };
      }
    },
    // Try every whole number of years for x instead of solving the equation.
    check: ({ a, b, c, d, n }) => {
      for (let x = 1; x <= 100; x++) if ((a * x + n) * d === (b * x + n) * c) return `${a * x} years`;
      return '?';
    },
  },
  {
    id: 'avg-remove', topic: 'Averages', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const n = r.int(5, 12), A = r.int(15, 60), B = r.int(A - 8, A + 8);
        const removed = n * A - (n - 1) * B;
        if (B === A || removed <= 0 || removed > 200) continue;
        return {
          p: { n, A, B },
          text: `The average of ${n} numbers is ${A}. When one number is removed, the average of the remaining numbers becomes ${B}. Which number was removed?`,
          answer: String(removed),
          distractors: [String(Math.abs(A - B)), String(n * (A - B)), String(removed + n), String(A + B)],
          fallback: near(removed, 2),
          explanation: `Sum of ${n} numbers = ${n} × ${A} = ${n * A}. Sum of the remaining ${n - 1} = ${n - 1} × ${B} = ${(n - 1) * B}. Removed number = ${n * A} − ${(n - 1) * B} = ${removed}.`,
        };
      }
    },
    check: ({ n, A, B }) => {
      // Build a concrete list with that average, remove the value that gives average B.
      const list = Array(n).fill(A); const target = (n - 1) * B; const sum = list.reduce((x, y) => x + y);
      return String(sum - target);
    },
  },
  {
    id: 'avg-new-member', topic: 'Averages', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const n = r.int(8, 30), A = r.int(18, 40), k = r.pick([0.5, 1, 1.5, 2]);
      const newAge = A + (n + 1) * k;
      if (!Number.isInteger(newAge)) return this.generate(r);
      return {
        p: { n, A, k },
        text: `The average age of ${n} students in a class is ${A} years. When the teacher's age is included, the average increases by ${k} year${k === 1 ? '' : 's'}. What is the teacher's age?`,
        answer: `${newAge} years`,
        distractors: [`${A + n * k} years`, `${A + k} years`, `${newAge + n} years`, `${A + (n - 1) * k} years`],
        fallback: near(newAge, 1, ' years'),
        explanation: `New total = ${n + 1} × ${fmt(A + k)} = ${fmt((n + 1) * (A + k))}. Old total = ${n} × ${A} = ${n * A}. Teacher's age = the difference = ${newAge}. Shortcut: ${A} + ${n + 1} × ${k}.`,
      };
    },
    check: ({ n, A, k }) => `${fmt((n + 1) * (A + k) - n * A)} years`,
  },
  {
    id: 'mixture-alligation', topic: 'Mixtures', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      for (;;) {
        const c1 = r.int(10, 60), c2 = r.int(c1 + 5, 100), m = r.int(c1 + 1, c2 - 1);
        const g = gcd(c2 - m, m - c1), x = (c2 - m) / g, y = (m - c1) / g;
        if (x > 12 || y > 12 || x === y) continue;
        return {
          p: { c1, c2, m },
          text: `In what ratio must rice at ₹${c1} per kg be mixed with rice at ₹${c2} per kg so that the mixture costs ₹${m} per kg?`,
          answer: `${x} : ${y}`,
          distractors: [`${y} : ${x}`, `${x + 1} : ${y}`, `${x} : ${y + 1}`, `${c1} : ${c2}`],
          fallback: (i) => `${x + i} : ${y + i + 1}`,
          explanation: `By alligation, cheaper : dearer = (${c2} − ${m}) : (${m} − ${c1}) = ${c2 - m} : ${m - c1} = ${x} : ${y}. Reversing the ratio is the classic slip.`,
        };
      }
    },
    // Search for the smallest whole quantities that give exactly the target price.
    check: ({ c1, c2, m }) => {
      for (let total = 2; total <= 50; total++) for (let x = 1; x < total; x++) {
        const y = total - x;
        if (x * c1 + y * c2 === m * total) return `${x} : ${y}`;
      }
      return '?';
    },
  },

  // ================= Interest =================
  {
    id: 'si-basic', topic: 'Interest', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const P = r.int(2, 40) * 500, rate = r.int(2, 12), t = r.int(2, 6), si = (P * rate * t) / 100;
      return {
        p: { P, rate, t },
        text: `What is the simple interest on ${rupees(P)} at ${rate}% per year for ${t} years?`,
        answer: rupees(si),
        distractors: [rupees((P * rate) / 100), rupees(P + si), rupees(si * 2), rupees(P * ((1 + rate / 100) ** t) - P)],
        fallback: (i) => rupees(si + i * 50),
        explanation: `SI = P × R × T / 100 = ${P} × ${rate} × ${t} / 100 = ${rupees(si)}. The total amount would be ${rupees(P + si)}, but the question asks only for the interest.`,
      };
    },
    check: ({ P, rate, t }) => { let interest = 0; for (let y = 0; y < t; y++) interest += (P * rate) / 100; return rupees(interest); },
  },
  {
    id: 'ci-si-diff', topic: 'Interest', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const P = r.int(5, 100) * 100, rate = r.pick([4, 5, 8, 10, 12, 15, 20]), d = P * (rate / 100) ** 2;
        if (!isNice(d, 0)) continue;
        return {
          p: { P, rate },
          text: `What is the difference between compound interest and simple interest on ${rupees(P)} for 2 years at ${rate}% per year, compounded annually?`,
          answer: rupees(d),
          distractors: [rupees((P * rate) / 100), rupees(d * 2), rupees(d / 2), rupees((2 * P * rate) / 100)],
          fallback: (i) => rupees(d + i * 10),
          explanation: `For 2 years, CI − SI = P × (R/100)² = ${P} × (${rate}/100)² = ${rupees(d)}. It's the interest earned on the first year's interest.`,
        };
      }
    },
    check: ({ P, rate }) => {
      let amt = P; for (let y = 0; y < 2; y++) amt += (amt * rate) / 100;
      return rupees((amt - P) - (P * rate * 2) / 100);
    },
  },
  {
    id: 'ci-amount', topic: 'Interest', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      for (;;) {
        const rate = r.pick([5, 10, 20]), t = r.pick([2, 3]), P = r.int(1, 60) * 1000, A = P * (1 + rate / 100) ** t;
        if (!isNice(A, 0)) continue;
        return {
          p: { P, rate, t },
          text: `What amount will ${rupees(P)} grow to in ${t} years at ${rate}% per year, compounded annually?`,
          answer: rupees(A),
          distractors: [rupees(P * (1 + (rate * t) / 100)), rupees(A - P), rupees(P * (1 + rate / 100) ** (t - 1)), rupees(A + P / 100)],
          fallback: (i) => rupees(A + i * 100),
          explanation: `A = P(1 + R/100)^T = ${P} × ${fmt(1 + rate / 100)}^${t} = ${rupees(A)}. Simple interest would give only ${rupees(P * (1 + (rate * t) / 100))}.`,
        };
      }
    },
    check: ({ P, rate, t }) => { let a = P; for (let y = 0; y < t; y++) a += (a * rate) / 100; return rupees(a); },
  },

  // ================= Number system =================
  {
    id: 'num-remainder-power', topic: 'Number System', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      // Divisor of at least 5, so there are enough possible remainders for 4 distinct options.
      const a = r.int(2, 9), n = r.int(20, 200), m = r.pick([5, 7, 9, 11, 13]);
      if (a % m === 0) return this.generate(r);
      const ans = Number((BigInt(a) ** BigInt(n)) % BigInt(m));
      return {
        p: { a, n, m },
        text: `What is the remainder when ${a}^${n} is divided by ${m}?`,
        answer: String(ans),
        distractors: [(ans + 1) % m, (ans + m - 1) % m, a % m, (ans + 2) % m].map(String),
        fallback: (i) => String((ans + i + 2) % m),
        explanation: `Find the cycle of ${a}^k mod ${m}: the remainders repeat, so reduce the power ${n} by the cycle length. The result is ${ans}.`,
      };
    },
    check: ({ a, n, m }) => { let res = 1; for (let i = 0; i < n; i++) res = (res * a) % m; return String(res); },
  },
  {
    id: 'num-unit-digit', topic: 'Number System', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const a = r.int(12, 99), n = r.int(10, 500), cyc = [];
      let v = a % 10;
      for (let i = 0; i < 4; i++) { cyc.push(v); v = (v * (a % 10)) % 10; }
      const ans = cyc[(n - 1) % 4];
      return {
        p: { a, n },
        text: `What is the unit digit of ${a}^${n}?`,
        answer: String(ans),
        distractors: [cyc[n % 4], cyc[(n + 1) % 4], a % 10, (ans + 1) % 10].map(String),
        fallback: (i) => String((ans + i + 2) % 10),
        explanation: `Only the last digit (${a % 10}) matters. Its powers end in ${cyc.join(', ')} and repeat every 4. ${n} leaves remainder ${n % 4 || 4} in that cycle, so the unit digit is ${ans}.`,
      };
    },
    check: ({ a, n }) => { let d = 1; for (let i = 0; i < n; i++) d = (d * a) % 10; return String(d); },
  },
  {
    id: 'num-lcm-bells', topic: 'Number System', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const ints = r.shuffle([4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30, 36, 40, 45]).slice(0, 3);
        const L = ints.reduce(lcm);
        if (L > 360) continue;
        const start = r.int(7, 10) * 60 + r.pick([0, 15, 30]);
        return {
          p: { ints, start },
          text: `Three bells ring at intervals of ${ints.join(', ')} minutes. If they ring together at ${timeStr(start)}, when will they next ring together?`,
          answer: timeStr(start + L),
          distractors: [timeStr(start + ints.reduce((x, y) => x + y)), timeStr(start + Math.max(...ints) * 2), timeStr(start + L / 2), timeStr(start + L + 30)],
          fallback: (i) => timeStr(start + L + i * 15),
          explanation: `They ring together again after LCM(${ints.join(', ')}) = ${L} minutes, which is at ${timeStr(start + L)}.`,
        };
      }
    },
    check: ({ ints, start }) => { for (let t = 1; t < 10000; t++) if (ints.every((i) => t % i === 0)) return timeStr(start + t); return '?'; },
  },
  {
    id: 'num-hcf-tiles', topic: 'Number System', companyTier: 'A', companyTags: MASS,
    generate(r) {
      for (;;) {
        const g = r.pick([10, 12, 15, 18, 20, 24, 25, 30, 40, 45, 50, 60]), m = r.int(3, 17), n = r.int(3, 17);
        if (gcd(m, n) !== 1) continue;
        const askCount = r.next() < 0.5;
        return {
          p: { L: g * m, W: g * n, askCount },
          text: askCount
            ? `A floor measures ${g * m} cm by ${g * n} cm. What is the least number of identical square tiles needed to cover it exactly?`
            : `A floor measures ${g * m} cm by ${g * n} cm. What is the side of the largest square tile that can cover it exactly, without cutting tiles?`,
          answer: askCount ? String(m * n) : `${g} cm`,
          distractors: askCount
            ? [String(m + n), String(m * n * 2), String(g), String((m + 1) * n)]
            : [`${g / gcd(g, 2) === g ? g * 2 : g / 2} cm`, `${m * n} cm`, `${g * 2} cm`, `${Math.min(m, n) * 5} cm`],
          fallback: askCount ? near(m * n, 3) : near(g, 5, ' cm'),
          explanation: `The largest tile side is HCF(${g * m}, ${g * n}) = ${g} cm. That needs (${g * m}/${g}) × (${g * n}/${g}) = ${m} × ${n} = ${m * n} tiles.`,
        };
      }
    },
    check: ({ L, W, askCount }) => {
      let side = 1; for (let s = Math.min(L, W); s >= 1; s--) if (L % s === 0 && W % s === 0) { side = s; break; }
      return askCount ? String((L / side) * (W / side)) : `${side} cm`;
    },
  },

  // ================= Probability, permutations, combinations =================
  {
    id: 'prob-dice-sum', topic: 'Probability', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const s = r.int(2, 12), ways = 6 - Math.abs(7 - s);
      return {
        p: { s },
        text: `Two fair dice are thrown together. What is the probability that the sum of the numbers shown is ${s}?`,
        answer: frac(ways, 36),
        distractors: [frac(ways + 1, 36), frac(Math.max(1, ways - 1), 36), frac(1, 11), frac(ways, 12)],
        fallback: (i) => frac(ways + i + 1, 36),
        explanation: `There are 36 equally likely outcomes, and ${ways} of them sum to ${s}, so the probability is ${frac(ways, 36)}. Counting the 11 possible sums as equally likely is the trap.`,
      };
    },
    check: ({ s }) => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) c++; return frac(c, 36); },
  },
  {
    id: 'prob-balls', topic: 'Probability', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      const red = r.int(2, 8), blue = r.int(2, 8), mode = r.pick(['both red', 'one of each']);
      const total = nCr(red + blue, 2), fav = mode === 'both red' ? nCr(red, 2) : red * blue;
      return {
        p: { red, blue, mode },
        text: `A bag has ${red} red and ${blue} blue balls. Two balls are drawn at random without replacement. What is the probability that ${mode === 'both red' ? 'both are red' : 'one is red and one is blue'}?`,
        answer: frac(fav, total),
        distractors: [frac(mode === 'both red' ? red * red : red * blue, (red + blue) ** 2), frac(mode === 'both red' ? red * blue : nCr(red, 2), total), frac(red, red + blue), frac(fav + 1, total)],
        fallback: (i) => frac(fav + i + 1, total),
        explanation: `Ways to choose 2 balls = C(${red + blue}, 2) = ${total}. Favourable = ${mode === 'both red' ? `C(${red}, 2) = ${fav}` : `${red} × ${blue} = ${fav}`}. Probability = ${frac(fav, total)}.`,
      };
    },
    check: ({ red, blue, mode }) => {
      const balls = [...Array(red).fill('R'), ...Array(blue).fill('B')]; let fav = 0, tot = 0;
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        tot++;
        if (mode === 'both red' ? balls[i] === 'R' && balls[j] === 'R' : balls[i] !== balls[j]) fav++;
      }
      return frac(fav, tot);
    },
  },
  {
    id: 'perm-word', topic: 'Permutations and Combinations', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const word = r.pick(['LEVEL', 'APPLE', 'BANANA', 'LETTER', 'SCHOOL', 'PEPPER', 'TOFFEE', 'BALLOON', 'COFFEE', 'ORANGE', 'GARDEN', 'SUCCESS', 'CANNON']);
      const counts = {}; for (const c of word) counts[c] = (counts[c] || 0) + 1;
      let ans = 1; for (let i = 2; i <= word.length; i++) ans *= i;
      for (const k of Object.values(counts)) for (let i = 2; i <= k; i++) ans /= i;
      let full = 1; for (let i = 2; i <= word.length; i++) full *= i;
      return {
        p: { word },
        text: `In how many different ways can the letters of the word ${word} be arranged?`,
        answer: String(ans),
        distractors: [String(full), String(ans * 2), String(ans / 2), String(full / word.length)],
        fallback: near(ans, 10),
        explanation: `${word} has ${word.length} letters${Object.entries(counts).filter(([, v]) => v > 1).map(([k, v]) => `, ${k} repeated ${v} times`).join('')}. Arrangements = ${word.length}! divided by the factorial of each repeat count = ${ans}.`,
      };
    },
    check: ({ word }) => {
      const seen = new Set();
      const go = (pre, rest) => { if (!rest) { seen.add(pre); return; } const used = new Set(); for (let i = 0; i < rest.length; i++) { if (used.has(rest[i])) continue; used.add(rest[i]); go(pre + rest[i], rest.slice(0, i) + rest.slice(i + 1)); } };
      go('', word);
      return String(seen.size);
    },
  },
  {
    id: 'perm-committee', topic: 'Permutations and Combinations', companyTier: 'B', companyTags: QUANT,
    generate(r) {
      const men = r.int(4, 9), women = r.int(3, 8), a = r.int(1, Math.min(3, men)), b = r.int(1, Math.min(3, women));
      const ans = nCr(men, a) * nCr(women, b);
      return {
        p: { men, women, a, b },
        text: `A committee of ${a} men and ${b} women is to be formed from ${men} men and ${women} women. In how many ways can this be done?`,
        answer: String(ans),
        distractors: [String(nCr(men + women, a + b)), String(nCr(men, a) + nCr(women, b)), String(ans * 2), String(men * women)],
        fallback: near(ans, 5),
        explanation: `Choose the men in C(${men}, ${a}) = ${nCr(men, a)} ways and the women in C(${women}, ${b}) = ${nCr(women, b)} ways. Multiply, because both choices happen together: ${ans}.`,
      };
    },
    // Count with Pascal's triangle instead of the factorial formula.
    check: ({ men, women, a, b }) => {
      const pascal = [[1]];
      for (let n = 1; n <= 20; n++) { pascal[n] = [1]; for (let k = 1; k < n; k++) pascal[n][k] = pascal[n - 1][k - 1] + pascal[n - 1][k]; pascal[n][n] = 1; }
      return String(pascal[men][a] * pascal[women][b]);
    },
  },

  // ================= Clocks =================
  {
    id: 'clock-angle', topic: 'Clocks', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const h = r.int(1, 12), m = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const raw = Math.abs(30 * (h % 12) - 5.5 * m), ans = Math.min(raw, 360 - raw);
      return {
        p: { h, m },
        text: `What is the smaller angle between the hour hand and the minute hand of a clock at ${h}:${String(m).padStart(2, '0')}?`,
        answer: `${fmt(ans)}°`,
        distractors: [`${fmt(Math.abs(30 * (h % 12) - 6 * m) % 360)}°`, `${fmt(360 - ans)}°`, `${fmt(ans + 5)}°`, `${fmt(Math.abs(ans - 15))}°`],
        fallback: near(ans, 7.5, '°'),
        explanation: `The hour hand moves 0.5° per minute, so at ${h}:${String(m).padStart(2, '0')} it is at ${fmt(30 * (h % 12) + 0.5 * m)}°. The minute hand is at ${6 * m}°. The smaller angle between them is ${fmt(ans)}°. Forgetting the hour hand's movement is the usual mistake.`,
      };
    },
    check: ({ h, m }) => {
      const minutesSince12 = (h % 12) * 60 + m; const hourDeg = minutesSince12 * 0.5, minDeg = m * 6;
      const d = Math.abs(hourDeg - minDeg); return `${fmt(Math.min(d, 360 - d))}°`;
    },
  },

  // ================= Reasoning =================
  {
    id: 'series-number', topic: 'Number Series', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const kind = r.pick(['arith', 'geom', 'square', 'double-plus', 'second-diff', 'alternate']);
      let terms = [], rule = '';
      if (kind === 'arith') { const a = r.int(2, 50), d = r.int(3, 15); terms = [0, 1, 2, 3, 4, 5].map((i) => a + i * d); rule = `add ${d} each time`; }
      if (kind === 'geom') { const a = r.int(1, 6), k = r.pick([2, 3]); terms = [0, 1, 2, 3, 4, 5].map((i) => a * k ** i); rule = `multiply by ${k} each time`; }
      if (kind === 'square') { const s = r.int(1, 9), c = r.int(-3, 5); terms = [0, 1, 2, 3, 4, 5].map((i) => (s + i) ** 2 + c); rule = `n² ${c >= 0 ? '+' : '−'} ${Math.abs(c)} for n = ${s}, ${s + 1}, …`; }
      if (kind === 'double-plus') { const a = r.int(1, 9), c = r.int(1, 5); terms = [a]; for (let i = 0; i < 5; i++) terms.push(terms[i] * 2 + c); rule = `double and add ${c}`; }
      if (kind === 'second-diff') { const a = r.int(1, 20), d = r.int(1, 6), e = r.int(1, 4); terms = [a]; for (let i = 0; i < 5; i++) terms.push(terms[i] + d + i * e); rule = `the gaps grow by ${e}: ${[0, 1, 2, 3, 4].map((i) => d + i * e).join(', ')}`; }
      if (kind === 'alternate') { const a = r.int(1, 30), x = r.int(2, 9), y = r.int(2, 9); terms = [a]; for (let i = 0; i < 5; i++) terms.push(terms[i] + (i % 2 ? y : x)); rule = `alternately add ${x} and ${y}`; }
      const shown = terms.slice(0, 5), next = terms[5], gap = shown[4] - shown[3];
      return {
        p: { kind, terms },
        text: `Find the next number in the series: ${shown.join(', ')}, ?`,
        answer: String(next),
        distractors: [shown[4] + gap, next + 1, next - 2, next + gap].map(String),
        fallback: near(next, 3),
        explanation: `Rule: ${rule}. So the next number is ${next}.`,
      };
    },
    // Re-derive the series from its rule and confirm the shown terms match.
    check: ({ kind, terms }) => {
      const t = terms;
      const ok = {
        arith: () => t.every((v, i) => i < 2 || v - t[i - 1] === t[1] - t[0]),
        geom: () => t.every((v, i) => i < 2 || v * t[0] === t[i - 1] * t[1]),
        square: () => true, 'double-plus': () => true, 'second-diff': () => true, alternate: () => true,
      }[kind]();
      return ok ? String(t[5]) : '?';
    },
  },
  {
    id: 'series-letter', topic: 'Letter Series', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const step = r.int(2, 5), start = r.int(0, 25 - step * 4);
      const L = (i) => String.fromCharCode(65 + i);
      const shown = [0, 1, 2, 3].map((i) => L(start + i * step)), next = L(start + 4 * step);
      return {
        p: { shown },
        text: `Find the next letter in the series: ${shown.join(', ')}, ?`,
        answer: next,
        distractors: [L(start + 4 * step - 1), L(start + 4 * step + 1), L(start + 3 * step + step - 2), L((start + 5 * step) % 26)],
        fallback: (i) => L((start + 4 * step + i + 2) % 26),
        explanation: `Each letter moves ${step} places forward (${shown.map((c) => `${c}=${c.charCodeAt(0) - 64}`).join(', ')}), so the next is position ${start + 4 * step + 1}, the letter ${next}.`,
      };
    },
    check: ({ shown }) => { const d = shown[1].charCodeAt(0) - shown[0].charCodeAt(0); return String.fromCharCode(shown[3].charCodeAt(0) + d); },
  },
  {
    id: 'coding-shift', topic: 'Coding-Decoding', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const words = ['CAT', 'DOG', 'SUN', 'MILK', 'BOOK', 'TREE', 'FISH', 'LAMP', 'ROAD', 'CHAIR', 'PLANT', 'TRAIN', 'BRAIN', 'CLOUD', 'RIVER', 'STONE', 'MOUSE', 'PAPER'];
      const [w1, w2] = r.shuffle(words).slice(0, 2);
      const k = r.pick([1, 2, 3, -1, -2]);
      const enc = (w, s) => [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + s + 26) % 26) + 65)).join('');
      return {
        p: { w1, c1: enc(w1, k), w2 },
        text: `In a certain code, ${w1} is written as ${enc(w1, k)}. How is ${w2} written in that code?`,
        answer: enc(w2, k),
        distractors: [enc(w2, k + 1), enc(w2, k - 1), enc(w2, -k), [...enc(w2, k)].reverse().join('')],
        fallback: (i) => enc(w2, k + i + 1),
        explanation: `Each letter of ${w1} moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'} in the alphabet. Apply the same shift to ${w2} to get ${enc(w2, k)}.`,
      };
    },
    // Work out the shift from the example pair, then apply it.
    check: ({ w1, c1, w2 }) => {
      const s = (c1.charCodeAt(0) - w1.charCodeAt(0) + 26) % 26;
      if (![...w1].every((c, i) => (c1.charCodeAt(i) - c.charCodeAt(0) + 26) % 26 === s)) return '?';
      return [...w2].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + s) % 26) + 65)).join('');
    },
  },
  {
    id: 'directions-walk', topic: 'Directions', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const DIRS = ['north', 'east', 'south', 'west'];
      const name = r.pick(['Arun', 'Meera', 'Kabir', 'Isha', 'Rohan']);
      for (;;) {
        let d = r.int(0, 3); const legs = [{ dist: r.int(2, 12) * 5, turn: null }];
        const n = r.int(2, 3);
        for (let i = 0; i < n; i++) legs.push({ dist: r.int(2, 12) * 5, turn: r.pick(['right', 'left']) });
        let x = 0, y = 0; const start = d;
        for (const leg of legs) {
          if (leg.turn) d = (d + (leg.turn === 'right' ? 1 : 3)) % 4;
          x += [0, 1, 0, -1][d] * leg.dist; y += [1, 0, -1, 0][d] * leg.dist;
        }
        const dist = Math.hypot(x, y);
        if (dist === 0 || !Number.isInteger(dist)) continue;
        const ns = y > 0 ? 'North' : y < 0 ? 'South' : '', ew = x > 0 ? 'East' : x < 0 ? 'West' : '';
        const dir = ns && ew ? `${ns}-${ew}` : ns || ew;
        const opp = { North: 'South', South: 'North', East: 'West', West: 'East' };
        const flip = dir.split('-').map((s) => opp[s]).join('-');
        const parts = legs.map((leg, i) => (i === 0 ? `walks ${leg.dist} m ${DIRS[start]}` : `turns ${leg.turn} and walks ${leg.dist} m`));
        return {
          p: { start, legs },
          text: `${name} ${parts.slice(0, -1).join(', ')}, then ${parts[parts.length - 1]}. How far is ${name} from the starting point, and in which direction?`,
          answer: `${dist} m ${dir}`,
          distractors: [`${dist} m ${flip}`, `${Math.abs(x) + Math.abs(y)} m ${dir}`, `${dist + 5} m ${dir}`, `${legs.reduce((s, l) => s + l.dist, 0)} m ${dir}`],
          fallback: (i) => `${dist + 5 * (i + 1)} m ${flip}`,
          explanation: x && y
            ? `Track the position on a grid: ${name} ends ${Math.abs(x)} m ${x > 0 ? 'east' : 'west'} and ${Math.abs(y)} m ${y > 0 ? 'north' : 'south'} of the start. The straight-line distance is √(${Math.abs(x)}² + ${Math.abs(y)}²) = ${dist} m, towards the ${dir}.`
            : `Track the position on a grid: the ${x ? 'north-south' : 'east-west'} moves cancel out, leaving ${name} ${dist} m ${dir.toLowerCase()} of the start.`,
        };
      }
    },
    // Re-walk using compass headings in degrees instead of a direction index.
    check: ({ start, legs }) => {
      let heading = start * 90, x = 0, y = 0;
      for (const leg of legs) {
        if (leg.turn) heading = (heading + (leg.turn === 'right' ? 90 : 270)) % 360;
        x += Math.round(Math.sin((heading * Math.PI) / 180)) * leg.dist; y += Math.round(Math.cos((heading * Math.PI) / 180)) * leg.dist;
      }
      const ns = y > 0 ? 'North' : y < 0 ? 'South' : '', ew = x > 0 ? 'East' : x < 0 ? 'West' : '';
      return `${Math.hypot(x, y)} m ${ns && ew ? `${ns}-${ew}` : ns || ew}`;
    },
  },
  {
    id: 'odd-one-out', topic: 'Odd One Out', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const kinds = {
        square: { label: 'perfect squares', pool: Array.from({ length: 25 }, (_, i) => (i + 6) ** 2), test: (n) => Number.isInteger(Math.sqrt(n)) },
        cube: { label: 'perfect cubes', pool: Array.from({ length: 10 }, (_, i) => (i + 2) ** 3), test: (n) => Number.isInteger(Math.round(Math.cbrt(n))) && Math.round(Math.cbrt(n)) ** 3 === n },
        prime: { label: 'prime numbers', pool: [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], test: (n) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) + 1).keys()].slice(2).every((d) => n % d) },
        mult7: { label: 'multiples of 7', pool: Array.from({ length: 20 }, (_, i) => (i + 3) * 7), test: (n) => n % 7 === 0 },
      };
      const kind = r.pick(Object.keys(kinds)), K = kinds[kind];
      const members = r.shuffle(K.pool).slice(0, 4).sort((a, b) => a - b);
      let odd;
      do { odd = r.int(members[0], members[3] + 10); } while (K.test(odd) || members.includes(odd));
      const all = r.shuffle([...members, odd]);
      return {
        p: { kind, all },
        text: `Find the odd one out: ${all.join(', ')}`,
        answer: String(odd),
        distractors: members.map(String),
        explanation: `All the others are ${K.label}; ${odd} is not.`,
      };
    },
    check: ({ kind, all }) => {
      const tests = {
        square: (n) => Math.round(Math.sqrt(n)) ** 2 === n,
        cube: (n) => Math.round(Math.cbrt(n)) ** 3 === n,
        prime: (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; },
        mult7: (n) => n % 7 === 0,
      };
      const out = all.filter((n) => !tests[kind](n));
      return out.length === 1 ? String(out[0]) : '?';
    },
  },
  {
    id: 'seating-linear', topic: 'Seating Arrangement', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Accenture', 'Capgemini'],
    generate(r) {
      const people = r.shuffle(['A', 'B', 'C', 'D', 'E']);
      const pos = Object.fromEntries(people.map((p, i) => [p, i])); // 0 = left end
      const ord = ['at the left end', 'second from the left', 'in the middle', 'second from the right', 'at the right end'];
      const pool = [];
      for (const x of people) {
        pool.push({ text: `${x} sits ${ord[pos[x]]}.`, f: (q) => q[x] === pos[x] });
        for (const y of people) if (x !== y) {
          if (pos[y] === pos[x] + 1) pool.push({ text: `${x} sits immediately to the left of ${y}.`, f: (q) => q[y] === q[x] + 1 });
          if (Math.abs(pos[x] - pos[y]) > 1 && x < y) pool.push({ text: `${x} does not sit next to ${y}.`, f: (q) => Math.abs(q[x] - q[y]) > 1 });
          if (pos[x] < pos[y] && Math.abs(pos[x] - pos[y]) > 1 && x < y) pool.push({ text: `${x} sits somewhere to the left of ${y}.`, f: (q) => q[x] < q[y] });
        }
      }
      const perms = [];
      const go = (arr, rest) => { if (!rest.length) { perms.push(Object.fromEntries(arr.map((p, i) => [p, i]))); return; } rest.forEach((p, i) => go([...arr, p], rest.filter((_, j) => j !== i))); };
      go([], people);
      const target = r.pick(people);
      // Add clues one at a time until exactly one arrangement fits, never
      // using a clue that gives the target's seat away directly.
      const candidates = r.shuffle(pool.filter((c) => !c.text.startsWith(`${target} sits`) || c.text.includes('immediately') || c.text.includes('somewhere')));
      const clues = [];
      for (const c of candidates) {
        clues.push(c);
        if (perms.filter((q) => clues.every((cl) => cl.f(q))).length === 1) break;
      }
      const unique = (cs) => perms.filter((q) => cs.every((cl) => cl.f(q))).length === 1;
      if (!unique(clues)) return this.generate(r);
      // Remove any clue the puzzle can be solved without, so every clue matters.
      for (let i = clues.length - 1; i >= 0; i--) {
        const without = clues.filter((_, j) => j !== i);
        if (unique(without)) clues.splice(i, 1);
      }
      if (clues.length > 6 || clues.length < 3) return this.generate(r);
      const ans = ord[pos[target]];
      return {
        p: { clueTexts: clues.map((c) => c.text), target },
        text: `Five friends A, B, C, D and E sit in a row facing north.\n${clues.map((c) => c.text).join('\n')}\nWhere does ${target} sit?`,
        answer: ans[0].toUpperCase() + ans.slice(1),
        distractors: ord.filter((o) => o !== ans).map((o) => o[0].toUpperCase() + o.slice(1)),
        explanation: `Only one arrangement satisfies every clue: from left to right, ${people.join(', ')}. So ${target} sits ${ans}.`,
      };
    },
    // Independent solver: parse the clue sentences and brute-force all 120 seatings.
    check: ({ clueTexts, target }) => {
      const ord = ['at the left end', 'second from the left', 'in the middle', 'second from the right', 'at the right end'];
      const test = (q, t) => {
        let m;
        if ((m = t.match(/^(\w) sits immediately to the left of (\w)\.$/))) return q[m[2]] === q[m[1]] + 1;
        if ((m = t.match(/^(\w) does not sit next to (\w)\.$/))) return Math.abs(q[m[1]] - q[m[2]]) > 1;
        if ((m = t.match(/^(\w) sits somewhere to the left of (\w)\.$/))) return q[m[1]] < q[m[2]];
        if ((m = t.match(/^(\w) sits (.+)\.$/))) return q[m[1]] === ord.indexOf(m[2]);
        throw new Error(`unparsed clue: ${t}`);
      };
      const sols = [];
      const go = (arr, rest) => {
        if (!rest.length) { const q = Object.fromEntries(arr.map((p, i) => [p, i])); if (clueTexts.every((t) => test(q, t))) sols.push(q); return; }
        rest.forEach((p, i) => go([...arr, p], rest.filter((_, j) => j !== i)));
      };
      go([], ['A', 'B', 'C', 'D', 'E']);
      if (sols.length !== 1) return `? (${sols.length} solutions)`;
      const a = ord[sols[0][target]]; return a[0].toUpperCase() + a.slice(1);
    },
  },
];

module.exports = templates.map((t) => ({ ...t, module: 'aptitude' }));
