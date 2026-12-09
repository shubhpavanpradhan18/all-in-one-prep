// Company test patterns, researched December 2026 from recent pattern
// guides and candidates' own test reports. Patterns change between drives,
// so the Companies page shows "last checked" and the sources. Where
// sources disagree, the count shows the reported range instead of
// picking one. Re-check these at the start of each placement season.

const LAST_CHECKED = new Date('2026-12-08');

module.exports = [
  {
    slug: 'tcs-nqt',
    company: 'TCS',
    testName: 'TCS NQT',
    roles: 'Ninja, Digital, Prime',
    companyTier: 'A',
    totalTime: 'About 190 minutes in one sitting',
    negativeMarking: 'None reported',
    summary:
      'An integrated test: everyone takes Foundation, and the Advanced section decides whether you are considered for the higher-paying Digital and Prime roles.',
    sections: [
      {
        stage: 'Foundation', name: 'Numerical Ability', questions: '20', minutes: '25',
        topics: ['Number system, LCM and HCF', 'Percentages', 'Profit and loss', 'Ratio and proportion',
          'Time and work', 'Speed, time and distance', 'Averages', 'Mixtures', 'Ages', 'Probability',
          'Permutations and combinations', 'Clocks and calendars', 'Data interpretation'],
        practice: { module: 'aptitude' },
      },
      {
        stage: 'Foundation', name: 'Verbal Ability', questions: '25', minutes: '25',
        topics: ['Sentence and word completion', 'Error identification', 'Passage ordering',
          'Formal and informal sentences', 'Meanings', 'Reading comprehension'],
        practice: { module: 'aptitude' },
      },
      {
        stage: 'Foundation', name: 'Reasoning Ability', questions: '20', minutes: '25',
        topics: ['Number and letter series', 'Seating arrangement', 'Blood relations', 'Directions',
          'Syllogism', 'Statement and conclusion', 'Data sufficiency', 'Visual reasoning'],
        practice: { module: 'aptitude' },
      },
      {
        stage: 'Advanced', name: 'Advanced Quantitative and Reasoning', questions: '15 (10 quant + 5 reasoning)', minutes: '25 (shared)',
        topics: ['Harder number systems', 'Interest', 'Probability', 'Permutations', 'Complex seating', 'Symbols and notations'],
        notes: 'Same topics as Foundation, at a higher difficulty.',
        practice: { module: 'aptitude' },
      },
      {
        stage: 'Advanced', name: 'Advanced Coding', questions: '2–3 (reports vary)', minutes: '90',
        topics: ['Scenario-based problems', 'Arrays and strings', 'Math and number problems', 'Basic greedy'],
        notes: 'Languages include C, C++, Java and Python. Problems are often written as short real-life scenarios.',
        practice: { module: 'dsa' },
      },
    ],
    afterTest: 'Technical, managerial and HR interviews. Expect questions on your projects, OOP and DBMS.',
    sources: [
      { title: 'PlacementPreparation.io: TCS NQT syllabus and pattern 2026', url: 'https://www.placementpreparation.io/tcs-nqt/syllabus-and-test-pattern/' },
      { title: 'PrepInsta: TCS NQT syllabus 2026', url: 'https://prepinsta.com/tcs-nqt/syllabus/' },
      { title: 'New Leaf: TCS NQT 2026 test pattern', url: 'https://www.newleafins.org/placement-prep/tcs-nqt/pattern' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'infosys',
    company: 'Infosys',
    testName: 'Infosys online test',
    roles: 'Systems Engineer, Specialist Programmer, DSE, Power Programmer',
    companyTier: 'A',
    totalTime: 'About 100 minutes (SE); SP and DSE add a longer coding assessment',
    negativeMarking: 'None reported',
    summary:
      'Five sections with a cut-off in each, so one weak section can fail you even with a high total.',
    sections: [
      { name: 'Mathematical Ability', topics: ['Arithmetic', 'Percentages', 'Ratios', 'Time, speed and distance', 'Number systems', 'Algebra'], practice: { module: 'aptitude' } },
      { name: 'Logical Reasoning', topics: ['Arrangements', 'Series', 'Coding-decoding', 'Syllogism'], notes: 'Often reported as the hardest section.', practice: { module: 'aptitude' } },
      { name: 'Verbal Ability', topics: ['Grammar', 'Vocabulary', 'Reading comprehension', 'Sentence ordering'], practice: { module: 'aptitude' } },
      { name: 'Pseudocode', topics: ['Output prediction', 'Loops and recursion', 'Bitwise operators'], practice: { module: 'cs_fundamentals', topic: 'Pseudocode' } },
      { name: 'Puzzle Solving', topics: ['Logic puzzles'], practice: { module: 'aptitude' } },
      { name: 'Coding (SP, DSE and PP tracks)', questions: '3', topics: ['Arrays', 'Strings', 'Greedy', 'Dynamic programming'], notes: 'Higher-paying tracks add a coding assessment; strong scores here lead to SP or Power Programmer offers.', practice: { module: 'dsa' } },
    ],
    afterTest: 'Technical and HR interviews, often close together on campus.',
    sources: [
      { title: 'FACE Prep: Infosys test pattern 2026', url: 'https://faceprep.in/article/infosys-test-pattern-and-infosys-questions-of-16th-june-2018-drive/' },
      { title: 'PrepInsta: Infosys syllabus and online test pattern 2026', url: 'https://prepinsta.com/infosys-syllabus/' },
      { title: 'Great Learning: Infosys SP and DSE interview guide 2026', url: 'https://www.mygreatlearning.com/blog/infosys-sp-dse-interview-guide-2026/' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'accenture',
    company: 'Accenture',
    testName: 'Accenture assessments',
    roles: 'Associate Software Engineer (ASE), Advanced ASE',
    companyTier: 'A',
    totalTime: 'Several separate online assessments',
    negativeMarking: 'None reported',
    summary:
      'Cognitive and coding rounds are reported as elimination rounds. A strong coding score moves you to the Advanced ASE role.',
    sections: [
      { stage: 'Round 1', name: 'Cognitive Assessment', topics: ['Critical reasoning', 'Abstract reasoning', 'Verbal ability'], practice: { module: 'aptitude' } },
      { stage: 'Round 1', name: 'Technical Assessment', questions: 'About 45', minutes: 'About 45', topics: ['Pseudocode', 'CS fundamentals', 'Networking', 'Cloud and MS Office basics'], practice: { module: 'cs_fundamentals' } },
      { stage: 'Round 1', name: 'Coding Assessment', questions: '2–3 (reports vary)', minutes: '45–60', topics: ['Arrays', 'Strings', 'Basic algorithms'], notes: "Runs on HackerRank. Accenture says some coding questions may include a built-in AI assistant.", practice: { module: 'dsa' } },
      { stage: 'Round 2', name: 'Communication Assessment', questions: 'About 20', minutes: 'About 30', topics: ['Reading aloud', 'Listening', 'Spoken English'], notes: 'AI-graded spoken English. Not on the platform yet.' },
    ],
    afterTest: 'A combined technical and HR interview.',
    sources: [
      { title: 'Accenture: Our hiring process', url: 'https://www.accenture.com/il-en/careers/explore-careers/area-of-interest/journey-to-accenture' },
      { title: 'FACE Prep: Accenture placement papers 2026', url: 'https://www.faceprep.in/article/accenture-placement-papers-with-solutions-for-freshers-face-prep/' },
      { title: 'LeetCode: Accenture AASE experience 2026', url: 'https://leetcode.com/discuss/post/8381531/accenture-interview-experience-2026-fres-wj1a/' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'wipro-nlth',
    company: 'Wipro',
    testName: 'Wipro NLTH / Elite NTH',
    roles: 'Project Engineer; Turbo for higher scorers',
    companyTier: 'A',
    totalTime: '60 minutes (short format) to about 128 minutes (full format)',
    negativeMarking: 'None reported',
    summary:
      'Reported in two formats: a short aptitude and essay test, and a full test that adds two coding problems. Your admit card says which you will get.',
    sections: [
      { name: 'Aptitude', questions: 'About 20 (short format)', topics: ['Quantitative', 'Logical reasoning', 'Verbal'], practice: { module: 'aptitude' } },
      { name: 'Written Communication', questions: '1 essay', minutes: 'About 20', topics: ['Essay on a general topic'], notes: 'Graded on grammar, structure and coherence. Practise with Prep for now.' },
      { name: 'Coding (full format)', questions: '2', minutes: '60', topics: ['Arrays', 'Strings', 'Math problems'], practice: { module: 'dsa' } },
    ],
    afterTest: 'Technical interview on DSA, OOP, DBMS and your projects, then HR.',
    sources: [
      { title: 'FACE Prep: Wipro NLTH 2026 pattern', url: 'https://www.faceprep.in/article/wipro-nlth-pattern-eligibility-and-syllabus-face-prep/' },
      { title: 'GUVI: Wipro Elite NTH exam pattern', url: 'https://www.guvi.in/blog/what-is-wipro-elite-nth/' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'cognizant-genc',
    company: 'Cognizant',
    testName: 'Cognizant GenC',
    roles: 'GenC, GenC Pro, GenC Next',
    companyTier: 'A',
    totalTime: 'Separate assessments on different days',
    negativeMarking: 'None reported',
    summary:
      'Communication, aptitude and technical assessments in sequence. Interview performance decides between GenC and GenC Next.',
    sections: [
      { stage: 'Step 1', name: 'Communication Assessment', topics: ['Reading sentences', 'Repeating sentences', 'Comprehension'], notes: 'Spoken English. Not on the platform yet.' },
      { stage: 'Step 2', name: 'Aptitude Assessment', topics: ['Quantitative', 'Logical reasoning'], notes: 'Some reports describe game-based puzzles here.', practice: { module: 'aptitude' } },
      { stage: 'Step 3', name: 'Technical Assessment', questions: '2 coding problems (commonly reported)', topics: ['Arrays', 'Strings', 'SQL'], practice: { module: 'dsa' } },
    ],
    afterTest: 'Technical and HR interview.',
    sources: [
      { title: 'GUVI: Cognizant GenC hiring 2026', url: 'https://www.guvi.in/blog/cognizant-genc-hiring/' },
      { title: 'Unstop: Cognizant GenC process and dates 2026', url: 'https://unstop.com/blog/cognizant-genc-hiring-process/amp' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'capgemini-exceller',
    company: 'Capgemini',
    testName: 'Capgemini Exceller',
    roles: 'Analyst, Senior Analyst',
    companyTier: 'A',
    totalTime: 'About 90–145 minutes depending on the drive',
    negativeMarking: 'None reported',
    summary:
      'Pseudocode is weighted heavily, and the old logical-reasoning MCQs have been replaced by game-based puzzles.',
    sections: [
      { name: 'Technical MCQs and Pseudocode', questions: 'About 40', minutes: '40–50', topics: ['Output prediction', 'Loops and conditions', 'Data structures basics', 'CS fundamentals'], practice: { module: 'cs_fundamentals', topic: 'Pseudocode' } },
      { name: 'English Communication', topics: ['Grammar', 'Reading comprehension', 'Vocabulary'], practice: { module: 'aptitude' } },
      { name: 'Game-Based Aptitude', topics: ['Pattern recognition', 'Memory', 'Deductive logic', 'Planning'], notes: 'Interactive puzzles scored on speed and accuracy. Not on the platform yet; reasoning practice still helps.' },
      { name: 'Behavioural Profiling', topics: ['Work-style questions'], notes: 'Reported as non-eliminatory.' },
      { name: 'Coding (Senior Analyst track)', topics: ['Arrays', 'Strings', 'Problem solving'], practice: { module: 'dsa' } },
    ],
    afterTest: 'Technical and HR interviews.',
    sources: [
      { title: 'FACE Prep: Capgemini online test pattern 2026', url: 'https://faceprep.in/article/capgemini-test-pattern-2019-for-capgemini-online-test-faceprep/' },
      { title: 'PrepInsta: Capgemini Exceller syllabus 2026', url: 'https://prepinsta.com/capgemini-syllabus/' },
    ],
    lastChecked: LAST_CHECKED,
  },
  {
    slug: 'amazon-sde1',
    company: 'Amazon',
    testName: 'Amazon SDE-1 online assessment',
    roles: 'SDE-1 (new grad), SDE intern',
    companyTier: 'D',
    totalTime: 'Varies; usually a single timed online session',
    negativeMarking: 'Not applicable (coding)',
    summary:
      "Recent 2026 reports describe a regular DSA problem plus an AI-assisted coding task on an existing codebase, then a work-style survey. Interviews add Leadership Principles questions to every round.",
    sections: [
      { stage: 'Online assessment', name: 'DSA coding', questions: '1–2', topics: ['Arrays and hashing', 'Sliding window', 'Heaps', 'Trees and graphs', 'Dynamic programming'], notes: 'Medium to hard. Optimised solutions with edge cases are expected.', practice: { module: 'dsa' } },
      { stage: 'Online assessment', name: 'AI-assisted coding task', questions: '1', topics: ['Reading an unfamiliar codebase', 'Debugging', 'Checking AI suggestions'], notes: 'The same skill as the newer code-comprehension rounds at Google and Meta. Code Reading practises it on short snippets; the real task uses a whole codebase.', practice: { module: 'code_reading' } },
      { stage: 'Online assessment', name: 'Work style assessment', topics: ['Behavioural survey based on Leadership Principles'] },
    ],
    afterTest: '3–4 interviews mixing DSA with Leadership Principles stories, including a Bar Raiser round.',
    sources: [
      { title: 'LeetCode: Amazon SDE-1 interview experience (Oct 2026)', url: 'https://leetcode.com/discuss/post/8568929/amazon-sde-1-interview-experience-by-dev-zbrm/' },
      { title: 'Glassdoor: Amazon SDE 1 interview review (Jun 2026)', url: 'https://www.glassdoor.co.in/Interview/Amazon-Interview-E6036-RVW104074847.htm' },
    ],
    lastChecked: LAST_CHECKED,
  },
];
