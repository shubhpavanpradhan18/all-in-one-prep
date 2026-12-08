// Aptitude, reasoning and verbal questions written to match the sections
// mass recruiters test (TCS NQT Foundation, Infosys, Wipro, Accenture
// Cognitive, Cognizant, Capgemini). Original questions, not copied papers.
//
// `check()` recomputes the answer independently; seed/verify.js fails if it
// doesn't match `correctAnswer`. Questions without `check` (verbal, some
// reasoning) are judgement-based and listed for human review.

const MASS = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'];

function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function lcm(...ns) { return ns.reduce((a, b) => (a * b) / gcd(a, b)); }

module.exports = [
  // ---------- Quantitative ----------
  {
    topic: 'Percentages', companyTier: 'A', companyTags: MASS,
    questionText: 'The price of a phone is increased by 25% and then decreased by 20%. What is the net change in its price?',
    options: ['No change', '5% increase', '5% decrease', '2% decrease'],
    correctAnswer: 'No change',
    explanation: 'Multiply the factors: 1.25 × 0.80 = 1.00, so the final price equals the original. Successive percentage changes multiply; they do not add.',
    check: () => (Math.abs(1.25 * 0.8 - 1) < 1e-9 ? 'No change' : '?'),
  },
  {
    topic: 'Profit and Loss', companyTier: 'A', companyTags: MASS,
    questionText: 'A shopkeeper marks an item 40% above its cost price and then gives a 10% discount on the marked price. What is his profit percentage?',
    options: ['26%', '30%', '36%', '24%'],
    correctAnswer: '26%',
    explanation: 'Take cost = 100. Marked price = 140. After a 10% discount the selling price is 126, so profit = 26 on 100 = 26%.',
    check: () => `${Math.round((100 * 1.4 * 0.9 - 100) * 100) / 100}%`,
  },
  {
    topic: 'Time and Work', companyTier: 'A', companyTags: MASS,
    questionText: 'A can finish a piece of work in 12 days and B can finish it in 18 days. How many days will they take working together?',
    options: ['7.2 days', '7.5 days', '6 days', '15 days'],
    correctAnswer: '7.2 days',
    explanation: 'In one day they finish 1/12 + 1/18 = 5/36 of the work. Time = 36/5 = 7.2 days.',
    check: () => `${Math.round(100 / (1 / 12 + 1 / 18)) / 100} days`,
  },
  {
    topic: 'Time and Work', companyTier: 'B', companyTags: ['TCS', 'Infosys'],
    questionText: 'A alone can do a job in 20 days and B alone in 30 days. They work together for 6 days, then A leaves. How many more days does B need to finish the job?',
    options: ['15', '12', '18', '10'],
    correctAnswer: '15',
    explanation: 'Together they do 1/20 + 1/30 = 1/12 per day, so in 6 days they finish half the job. B does 1/30 per day, so the remaining 1/2 takes 15 days.',
    check: () => String(Math.round((1 - 6 * (1 / 20 + 1 / 30)) / (1 / 30))),
  },
  {
    topic: 'Speed and Distance', companyTier: 'A', companyTags: MASS,
    questionText: 'A train 240 m long crosses a pole in 12 seconds. What is its speed in km/h?',
    options: ['72 km/h', '60 km/h', '80 km/h', '64 km/h'],
    correctAnswer: '72 km/h',
    explanation: 'Crossing a pole means covering the train\'s own length: 240 m in 12 s = 20 m/s. Multiply by 18/5 to convert: 20 × 18/5 = 72 km/h.',
    check: () => `${(240 / 12) * 18 / 5} km/h`,
  },
  {
    topic: 'Speed and Distance', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Wipro'],
    questionText: 'Two trains, 150 m and 100 m long, run on parallel tracks in opposite directions at 54 km/h and 36 km/h. How long do they take to cross each other completely?',
    options: ['10 seconds', '12.5 seconds', '9 seconds', '25 seconds'],
    correctAnswer: '10 seconds',
    explanation: 'In opposite directions, speeds add: 90 km/h = 25 m/s. They must cover both lengths, 250 m, so the time is 250 / 25 = 10 seconds.',
    check: () => `${(150 + 100) / ((54 + 36) * 5 / 18)} seconds`,
  },
  {
    topic: 'Ratio and Proportion', companyTier: 'A', companyTags: MASS,
    questionText: '₹7,200 is divided among A, B and C in the ratio 3 : 4 : 5. What is B\'s share?',
    options: ['₹2,400', '₹1,800', '₹3,000', '₹2,880'],
    correctAnswer: '₹2,400',
    explanation: 'Total parts = 3 + 4 + 5 = 12. B gets 4/12 of 7,200 = ₹2,400.',
    check: () => `₹${(7200 * 4 / 12).toLocaleString('en-IN')}`,
  },
  {
    topic: 'Averages', companyTier: 'A', companyTags: MASS,
    questionText: 'The average of 5 numbers is 24. When one number is removed, the average of the remaining numbers becomes 22. Which number was removed?',
    options: ['32', '30', '28', '34'],
    correctAnswer: '32',
    explanation: 'Total of 5 numbers = 5 × 24 = 120. Total of the remaining 4 = 4 × 22 = 88. Removed number = 120 − 88 = 32.',
    check: () => String(5 * 24 - 4 * 22),
  },
  {
    topic: 'Interest', companyTier: 'A', companyTags: MASS,
    questionText: 'What is the difference between compound interest and simple interest on ₹10,000 for 2 years at 10% per year, compounded annually?',
    options: ['₹100', '₹50', '₹200', '₹110'],
    correctAnswer: '₹100',
    explanation: 'Simple interest = 10,000 × 10% × 2 = ₹2,000. Compound amount = 10,000 × 1.1² = ₹12,100, so CI = ₹2,100. Difference = ₹100. Shortcut for 2 years: P × (r/100)² = 10,000 × 0.01 = 100.',
    check: () => `₹${Math.round(10000 * 1.1 * 1.1 - 10000 - 10000 * 0.1 * 2)}`,
  },
  {
    topic: 'Interest', companyTier: 'B', companyTags: ['TCS', 'Infosys'],
    questionText: 'A sum of money doubles itself in 5 years at simple interest. In how many years will it become four times itself at the same rate?',
    options: ['15 years', '20 years', '10 years', '12 years'],
    correctAnswer: '15 years',
    explanation: 'Doubling means the interest equals the principal in 5 years, so the rate is 20% a year. Four times needs interest of 3 × principal = 300%, which takes 300 / 20 = 15 years.',
    check: () => `${(3 * 100) / (100 / 5)} years`,
  },
  {
    topic: 'Number System', companyTier: 'B', companyTags: ['TCS', 'Infosys'],
    questionText: 'What is the remainder when 2¹⁰⁰ is divided by 7?',
    options: ['2', '1', '4', '3'],
    correctAnswer: '2',
    explanation: 'Powers of 2 mod 7 repeat every 3 steps: 2, 4, 1, 2, 4, 1, … Since 100 = 3 × 33 + 1, 2¹⁰⁰ leaves the same remainder as 2¹, which is 2.',
    check: () => String((2n ** 100n) % 7n),
  },
  {
    topic: 'Number System', companyTier: 'A', companyTags: MASS,
    questionText: 'Three bells ring at intervals of 12, 18 and 30 minutes. If they ring together at 9:00 AM, when will they next ring together?',
    options: ['12:00 PM', '11:30 AM', '10:30 AM', '1:00 PM'],
    correctAnswer: '12:00 PM',
    explanation: 'They ring together again after LCM(12, 18, 30) = 180 minutes = 3 hours, so at 12:00 PM.',
    check: () => {
      const mins = 9 * 60 + lcm(12, 18, 30);
      const h = Math.floor(mins / 60); const m = mins % 60;
      return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
    },
  },
  {
    topic: 'Probability', companyTier: 'A', companyTags: MASS,
    questionText: 'Two fair dice are thrown together. What is the probability that the sum of the numbers is 8?',
    options: ['5/36', '1/6', '1/9', '7/36'],
    correctAnswer: '5/36',
    explanation: 'The pairs that sum to 8 are (2,6), (3,5), (4,4), (5,3) and (6,2): 5 outcomes out of 36.',
    check: () => {
      let n = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === 8) n++;
      const g = gcd(n, 36);
      return `${n / g}/${36 / g}`;
    },
  },
  {
    topic: 'Permutations and Combinations', companyTier: 'A', companyTags: MASS,
    questionText: 'In how many different ways can the letters of the word LEVEL be arranged?',
    options: ['30', '60', '120', '20'],
    correctAnswer: '30',
    explanation: '5 letters with L repeated twice and E repeated twice: 5! / (2! × 2!) = 120 / 4 = 30.',
    check: () => {
      const seen = new Set();
      const perm = (s, rest) => {
        if (!rest.length) { seen.add(s); return; }
        for (let i = 0; i < rest.length; i++) perm(s + rest[i], rest.slice(0, i) + rest.slice(i + 1));
      };
      perm('', 'LEVEL');
      return String(seen.size);
    },
  },
  {
    topic: 'Ages', companyTier: 'A', companyTags: MASS,
    questionText: 'The ratio of the present ages of A and B is 4 : 5. After 6 years, the ratio will be 6 : 7. What is A\'s present age?',
    options: ['12 years', '16 years', '15 years', '18 years'],
    correctAnswer: '12 years',
    explanation: 'Let the ages be 4x and 5x. Then (4x + 6) / (5x + 6) = 6/7, so 28x + 42 = 30x + 36, which gives x = 3. A is 4 × 3 = 12.',
    check: () => {
      for (let x = 1; x < 50; x++) if ((4 * x + 6) * 7 === (5 * x + 6) * 6) return `${4 * x} years`;
      return '?';
    },
  },
  {
    topic: 'Mixtures', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Wipro'],
    questionText: 'Milk costs ₹30 per litre. How many litres of water must be added to 40 litres of milk so that the mixture is worth ₹24 per litre?',
    options: ['10 litres', '8 litres', '12 litres', '6 litres'],
    correctAnswer: '10 litres',
    explanation: 'Water is free, so the total value stays 40 × 30 = ₹1,200. At ₹24 per litre that buys 1,200 / 24 = 50 litres, so 10 litres of water are added.',
    check: () => `${(40 * 30) / 24 - 40} litres`,
  },
  {
    topic: 'Clocks', companyTier: 'A', companyTags: ['TCS', 'Infosys'],
    questionText: 'What is the angle between the hour hand and the minute hand of a clock at 3:40?',
    options: ['130°', '120°', '140°', '110°'],
    correctAnswer: '130°',
    explanation: 'The hour hand is at 3 × 30 + 40 × 0.5 = 110°. The minute hand is at 40 × 6 = 240°. The difference is 130°.',
    check: () => { const d = Math.abs((3 * 30 + 40 * 0.5) - 40 * 6); return `${Math.min(d, 360 - d)}°`; },
  },

  // ---------- Reasoning ----------
  {
    topic: 'Number Series', companyTier: 'A', companyTags: MASS,
    questionText: 'Find the next number in the series: 2, 6, 12, 20, 30, ?',
    options: ['42', '40', '44', '36'],
    correctAnswer: '42',
    explanation: 'Each term is n × (n + 1): 1×2, 2×3, 3×4, 4×5, 5×6, so the next is 6 × 7 = 42. The gaps 4, 6, 8, 10, 12 also show it.',
    check: () => String(6 * 7),
  },
  {
    topic: 'Number Series', companyTier: 'A', companyTags: MASS,
    questionText: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
    options: ['127', '125', '126', '129'],
    correctAnswer: '127',
    explanation: 'Each term is the previous term × 2 + 1. So 63 × 2 + 1 = 127.',
    check: () => String(63 * 2 + 1),
  },
  {
    topic: 'Letter Series', companyTier: 'A', companyTags: MASS,
    questionText: 'Find the next letter in the series: B, E, H, K, ?',
    options: ['N', 'M', 'O', 'L'],
    correctAnswer: 'N',
    explanation: 'Each letter moves 3 places forward: B (2), E (5), H (8), K (11), so next is the 14th letter, N.',
    check: () => String.fromCharCode('K'.charCodeAt(0) + 3),
  },
  {
    topic: 'Coding-Decoding', companyTier: 'A', companyTags: MASS,
    questionText: 'If CAT is written as DBU in a certain code, how is DOG written in that code?',
    options: ['EPH', 'EOH', 'DPH', 'FPI'],
    correctAnswer: 'EPH',
    explanation: 'Each letter moves one place forward: C→D, A→B, T→U. So D→E, O→P, G→H gives EPH.',
    check: () => [...'DOG'].map((c) => String.fromCharCode(c.charCodeAt(0) + 1)).join(''),
  },
  {
    topic: 'Blood Relations', companyTier: 'A', companyTags: MASS,
    questionText: "Pointing to a man, Riya says, \"He is the son of my paternal grandfather's only son.\" How is the man related to Riya?",
    options: ['Brother', 'Cousin', 'Father', 'Uncle'],
    correctAnswer: 'Brother',
    explanation: "Riya's paternal grandfather is her father's father, and his only son must be Riya's father. The son of Riya's father is Riya's brother. Watch for the word \"paternal\": without it, a maternal grandfather's son would be an uncle, and the answer would change to cousin.",
  },
  {
    topic: 'Directions', companyTier: 'A', companyTags: MASS,
    questionText: 'Arun walks 10 m north, turns right and walks 6 m, then turns right again and walks 10 m. How far is he from his starting point, and in which direction?',
    options: ['6 m East', '6 m West', '16 m East', '10 m North'],
    correctAnswer: '6 m East',
    explanation: 'North 10 m, then right means east 6 m, then right again means south 10 m. The north and south moves cancel, leaving him 6 m east of the start.',
    check: () => {
      // dir 0 = N, 1 = E, 2 = S, 3 = W; turning right adds 1
      let x = 0, y = 0, d = 0;
      const moves = [[10, 0], [6, 1], [10, 1]]; // [distance, right turns before walking]
      for (const [dist, turns] of moves) {
        d = (d + turns) % 4;
        x += [0, 1, 0, -1][d] * dist; y += [1, 0, -1, 0][d] * dist;
      }
      if (y !== 0) return '?';
      return `${Math.abs(x)} m ${x > 0 ? 'East' : 'West'}`;
    },
  },
  {
    topic: 'Syllogism', companyTier: 'A', companyTags: MASS,
    questionText: 'Statements: All pens are books. Some books are bags.\nConclusions:\nI. Some pens are bags.\nII. Some bags are books.\nWhich conclusion follows?',
    options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither follows'],
    correctAnswer: 'Only II follows',
    explanation: 'II is the statement "Some books are bags" reversed, which is always valid. I does not follow: the books that are bags may not include any pens.',
  },
  {
    topic: 'Seating Arrangement', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Accenture'],
    questionText: 'Five friends A, B, C, D and E sit in a row facing north. C sits in the middle. A sits immediately to the left of C. E sits at the right end. B does not sit next to E. Who sits second from the right?',
    options: ['D', 'B', 'A', 'C'],
    correctAnswer: 'D',
    explanation: 'Number the seats 1 to 5 from the left. C = 3, A = 2, E = 5. B and D take seats 1 and 4, and B cannot be next to E, so B = 1 and D = 4. Second from the right is seat 4: D.',
    check: () => {
      const people = ['A', 'B', 'C', 'D', 'E'];
      const results = new Set();
      const permute = (arr, rest) => {
        if (!rest.length) {
          const pos = Object.fromEntries(arr.map((p, i) => [p, i + 1]));
          if (pos.C === 3 && pos.A === pos.C - 1 && pos.E === 5 && Math.abs(pos.B - pos.E) !== 1) results.add(arr[3]);
          return;
        }
        rest.forEach((p, i) => permute([...arr, p], rest.filter((_, j) => j !== i)));
      };
      permute([], people);
      return results.size === 1 ? [...results][0] : '?';
    },
  },
  {
    topic: 'Odd One Out', companyTier: 'A', companyTags: MASS,
    questionText: 'Find the odd one out: 121, 169, 225, 289, 323',
    options: ['323', '225', '121', '289'],
    correctAnswer: '323',
    explanation: '121, 169, 225 and 289 are the squares of 11, 13, 15 and 17. 323 is 17 × 19, not a perfect square.',
    check: () => String([121, 169, 225, 289, 323].find((n) => !Number.isInteger(Math.sqrt(n)))),
  },

  // ---------- Verbal (human-reviewed, no automatic check) ----------
  {
    topic: 'Error Spotting', companyTier: 'A', companyTags: MASS,
    questionText: 'Which part of this sentence has an error?\n"Neither the manager nor his assistants was present at the meeting."',
    options: ['Neither the manager', 'nor his assistants', 'was present', 'No error'],
    correctAnswer: 'was present',
    explanation: 'With "neither … nor", the verb agrees with the nearer subject. "Assistants" is plural, so it should be "were present".',
  },
  {
    topic: 'Sentence Completion', companyTier: 'A', companyTags: MASS,
    questionText: 'Choose the word that best completes the sentence:\n"The new policy was so ______ that even its supporters struggled to explain it."',
    options: ['convoluted', 'lucid', 'popular', 'brief'],
    correctAnswer: 'convoluted',
    explanation: '"Struggled to explain it" signals something complicated. Convoluted means extremely complex; lucid means the opposite.',
  },
  {
    topic: 'Vocabulary', companyTier: 'A', companyTags: MASS,
    questionText: 'Choose the word closest in meaning to METICULOUS.',
    options: ['careful', 'careless', 'quick', 'generous'],
    correctAnswer: 'careful',
    explanation: 'Meticulous means showing great attention to detail, so "careful" is closest.',
  },
  {
    topic: 'Para Jumbles', companyTier: 'A', companyTags: ['TCS', 'Infosys', 'Capgemini'],
    questionText: 'Arrange the sentences in a logical order:\nP: It started as a small project in a college lab.\nQ: Today, millions of people use it every day.\nR: Within two years, it had spread to other campuses.\nS: Its founders never imagined such growth.',
    options: ['PRQS', 'PQRS', 'RPSQ', 'SPRQ'],
    correctAnswer: 'PRQS',
    explanation: 'The time markers order it: it started (P), within two years it spread (R), today millions use it (Q), and S comments on that growth, so it comes last.',
  },
  {
    topic: 'Formal Writing', companyTier: 'A', companyTags: ['TCS', 'Wipro', 'Accenture'],
    questionText: 'Which sentence is most suitable for a formal email to your manager?',
    options: [
      'Hey, need leave tomorrow.',
      'I would like to request leave for tomorrow, 12 March.',
      'Gonna take leave tmrw, ok?',
      'Leave tomorrow. Thanks.',
    ],
    correctAnswer: 'I would like to request leave for tomorrow, 12 March.',
    explanation: 'A formal request is polite, complete and specific. It uses full words, a clear request and the exact date.',
  },
].map((q) => ({ ...q, module: 'aptitude', type: 'mcq' }));
