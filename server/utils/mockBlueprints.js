// How each company mock test is built from the question bank. Section order,
// counts and timings follow the reported patterns in seed/patterns.js;
// where reports give no number, a typical size is used and the test's
// intro says so. "quick" is about a third of the real test, for practice
// in a short break.
//
// Sections the bank can't support yet (spoken English, essays, game-based
// aptitude) are listed in notIncluded so students know what the mock
// leaves out.

const QUANT = ['Speed and Distance', 'Number System', 'Time and Work', 'Interest', 'Percentages', 'Profit and Loss',
  'Averages', 'Permutations and Combinations', 'Probability', 'Ratio and Proportion', 'Ages', 'Mixtures', 'Clocks'];
const REASONING = ['Number Series', 'Letter Series', 'Coding-Decoding', 'Directions', 'Seating Arrangement',
  'Odd One Out', 'Blood Relations', 'Syllogism'];
const PUZZLES = ['Seating Arrangement', 'Blood Relations', 'Directions', 'Coding-Decoding'];
const VERBAL = ['Vocabulary', 'Idioms', 'Spelling', 'Sentence Completion', 'Error Spotting',
  'Active and Passive Voice', 'Reported Speech', 'Para Jumbles', 'Formal Writing', 'Reading Comprehension'];
const CS = ['Pseudocode', 'Operating Systems', 'DBMS', 'Computer Networks', 'OOP'];
const SD_CONCEPTS = ['Scalability Basics', 'Load Balancing', 'Caching', 'Databases and Storage', 'Sharding and Replication',
  'Consistency and CAP', 'Queues and Async Processing', 'APIs and Communication', 'Rate Limiting and Reliability'];
const CODE_REVIEW = ['Find the Bug', 'Fix the Bug', 'Time Complexity', 'Code Purpose'];
const EASY_CODING = ['Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Sliding Window', 'Greedy', 'Stack', 'Sorting'];
const PRODUCT_CODING = ['Arrays', 'Hashing', 'Sliding Window', 'Two Pointers', 'Heap', 'Trees', 'Graphs',
  'Dynamic Programming', 'Greedy', 'Intervals', 'Binary Search'];


const mcq = (name, module, topics, full, quick, tiers) => ({ name, kind: 'mcq', module, topics, tiers, full, quick });
const coding = (name, topics, tiers, full, quick) => ({ name, kind: 'coding', module: 'dsa', topics, tiers, full, quick });
const size = (questions, minutes) => ({ questions, minutes });

module.exports = [
  {
    slug: 'tcs-nqt', company: 'TCS', testName: 'TCS NQT', tier: 'A',
    about: 'Foundation sections for everyone, then the Advanced sections that decide Digital and Prime roles.',
    sections: [
      mcq('Numerical Ability', 'aptitude', QUANT, size(20, 25), size(7, 9)),
      mcq('Verbal Ability', 'aptitude', VERBAL, size(25, 25), size(8, 8)),
      mcq('Reasoning Ability', 'aptitude', REASONING, size(20, 25), size(7, 9)),
      mcq('Advanced Quantitative and Reasoning', 'aptitude', [...QUANT, ...REASONING], size(15, 25), size(5, 9), ['B', 'C', 'D']),
      coding('Advanced Coding', EASY_CODING, ['A', 'B'], size(2, 90), size(1, 30)),
    ],
    notIncluded: [],
  },
  {
    slug: 'infosys', company: 'Infosys', testName: 'Infosys online test', tier: 'A',
    about: 'Five sections, each with its own cut-off in the real test, so balance matters more than the total.',
    sections: [
      mcq('Mathematical Ability', 'aptitude', QUANT, size(10, 35), size(4, 14), ['B', 'C', 'D']),
      mcq('Logical Reasoning', 'aptitude', REASONING, size(15, 25), size(5, 9)),
      mcq('Verbal Ability', 'aptitude', VERBAL, size(20, 20), size(7, 7)),
      mcq('Pseudocode', 'cs_fundamentals', ['Pseudocode'], size(5, 10), size(3, 6)),
      mcq('Puzzle Solving', 'aptitude', PUZZLES, size(4, 10), size(2, 5)),
      coding('Coding (SP and DSE tracks)', [...EASY_CODING, 'Dynamic Programming'], ['B', 'C'], size(3, 180), size(1, 45)),
    ],
    notIncluded: [],
    sizeNote: 'Infosys does not publish section sizes; these are typical sizes from candidate reports.',
  },
  {
    slug: 'accenture', company: 'Accenture', testName: 'Accenture assessments', tier: 'A',
    about: 'Cognitive and technical MCQs, then a coding round on HackerRank.',
    sections: [
      mcq('Cognitive Assessment', 'aptitude', [...QUANT, ...REASONING, ...VERBAL], size(30, 35), size(8, 10)),
      mcq('Technical Assessment', 'cs_fundamentals', CS, size(45, 45), size(12, 12)),
      coding('Coding Assessment', EASY_CODING, ['A', 'B'], size(2, 45), size(1, 25)),
    ],
    notIncluded: ['Communication assessment: spoken English, not on the platform yet.'],
  },
  {
    slug: 'wipro-nlth', company: 'Wipro', testName: 'Wipro NLTH', tier: 'A',
    about: 'A short aptitude section followed by two coding problems.',
    sections: [
      mcq('Aptitude', 'aptitude', [...QUANT, ...REASONING, ...VERBAL], size(20, 25), size(8, 10)),
      coding('Coding', EASY_CODING, ['A', 'B'], size(2, 60), size(1, 25)),
    ],
    notIncluded: ['Written communication: an essay, graded on writing. Practise it with Prep for now.'],
  },
  {
    slug: 'cognizant-genc', company: 'Cognizant', testName: 'Cognizant GenC', tier: 'A',
    about: 'Aptitude, then a technical round with two coding problems.',
    sections: [
      mcq('Aptitude Assessment', 'aptitude', [...QUANT, ...REASONING], size(24, 35), size(8, 12)),
      coding('Technical Assessment', EASY_CODING, ['A', 'B'], size(2, 60), size(1, 25)),
    ],
    notIncluded: ['Communication assessment: spoken English, not on the platform yet.', 'SQL questions in the technical round.'],
    sizeNote: 'Section sizes vary between drives; these are typical sizes from candidate reports.',
  },
  {
    slug: 'capgemini-exceller', company: 'Capgemini', testName: 'Capgemini Exceller', tier: 'A',
    about: 'Pseudocode and technical MCQs, plus coding for the Senior Analyst track.',
    sections: [
      mcq('Technical MCQs and Pseudocode', 'cs_fundamentals', CS, size(40, 45), size(12, 14)),
      mcq('English Communication', 'aptitude', VERBAL, size(15, 15), size(6, 6)),
      mcq('Logical reasoning practice', 'aptitude', REASONING, size(12, 15), size(5, 6)),
      coding('Coding (Senior Analyst track)', EASY_CODING, ['A', 'B'], size(2, 45), size(1, 25)),
    ],
    notIncluded: ['Game-based aptitude: interactive puzzles. The reasoning section is the closest practice here.',
      'Behavioural profiling.'],
  },
  {
    slug: 'amazon-sde1', company: 'Amazon', testName: 'Amazon SDE-1 online assessment', tier: 'D',
    about: 'Medium to hard coding problems where efficient solutions and edge cases decide the result.',
    sections: [
      coding('DSA coding', PRODUCT_CODING, ['C', 'D'], size(2, 70), size(1, 35)),
      mcq('Code comprehension', 'code_reading', CODE_REVIEW, size(12, 25), size(5, 10)),
    ],
    notIncluded: ['AI-assisted coding task in a real codebase. The code comprehension section practises the same reading and debugging skill on short snippets.',
      'Work style assessment.'],
  },
  {
    slug: 'code-comprehension', company: 'Any company', testName: 'Code comprehension round', tier: 'B',
    about: 'Read code instead of writing it: predict what it prints, find and fix bugs, judge its complexity and work out what it does. Snippets come in Python, Java, C++ and JavaScript.',
    sizeNote: 'Companies don\'t publish a fixed size for this round, so this uses a typical length.',
    sections: [
      mcq('Predict the output', 'code_reading', ['Predict the Output'], size(10, 15), size(4, 6)),
      mcq('Find and fix the bug', 'code_reading', ['Find the Bug', 'Fix the Bug'], size(10, 20), size(4, 8)),
      mcq('Complexity and purpose', 'code_reading', ['Time Complexity', 'Code Purpose'], size(10, 15), size(4, 6)),
    ],
    notIncluded: [],
  },
  {
    slug: 'non-technical-roles', company: 'Any company', testName: 'Non-technical roles test', tier: 'A',
    about: 'For operations, business process, sales and analyst roles: aptitude and English first, then business sense and workplace judgement.',
    sizeNote: 'Process and BPS drives (such as TCS BPS or Genpact) don\'t publish one fixed pattern, so this is a practice format built from what candidates report.',
    sections: [
      mcq('Numerical ability', 'aptitude', QUANT, size(15, 20), size(5, 7)),
      mcq('Verbal ability', 'aptitude', VERBAL, size(20, 20), size(7, 7)),
      mcq('Reasoning', 'aptitude', REASONING, size(15, 18), size(5, 6)),
      mcq('Business and data', 'business', ['Business Maths', 'Data Interpretation', 'Excel Formulas', 'Business Basics', 'Finance Basics', 'Marketing'], size(12, 18), size(4, 6)),
      mcq('Workplace judgement', 'business', ['Situational Judgement', 'Customer Service', 'Business Communication'], size(10, 10), size(4, 4)),
    ],
    notIncluded: ['Spoken rounds (JAM, Versant, voice and accent), email writing and group discussion. Practise these on the Communication page.', 'Typing speed tests.'],
  },
  {
    slug: 'system-design-basics', company: 'Any company', testName: 'System design fundamentals', tier: 'C',
    about: 'The written side of a design round: core concepts, quick estimates and object-oriented design. Good warm-up before a design interview.',
    sizeNote: 'Online tests rarely have a design section, so this is a practice format, not a copy of one company\'s test.',
    sections: [
      mcq('Design concepts', 'system_design', SD_CONCEPTS, size(15, 18), size(6, 7)),
      mcq('Back-of-the-envelope estimation', 'system_design', ['Estimation'], size(6, 12), size(3, 6)),
      mcq('Object-oriented design', 'system_design', ['SOLID Principles', 'Design Patterns', 'Object-Oriented Design', 'Case Studies'], size(10, 12), size(4, 5)),
    ],
    notIncluded: ['Drawing and discussing a full design. Practise that in a System design mock interview.'],
  },
];
