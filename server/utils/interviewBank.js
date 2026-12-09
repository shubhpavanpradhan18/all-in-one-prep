// Questions for mock interviews, grouped by interview type. Each has the
// points a strong answer covers ("lookFor"). The AI interviewer uses them to
// decide on a follow-up, and the evaluator uses them to judge accuracy, so
// feedback is anchored to fixed points instead of the model's guesswork.
// lookFor never leaves the server.

const Q = (key, area, prompt, lookFor) => ({ key, area, prompt, lookFor });

const HR = {
  intro: Q('intro', 'Introduction', 'To start, tell me a little about yourself.', [
    'Brief education background', 'Relevant skills and one or two projects or achievements',
    'Why this role or field interests them', 'Kept to about one to two minutes, not a line-by-line reading of the resume',
  ]),
  closing: Q('your-questions', 'Closing', 'We are almost done. Do you have any questions for us?', [
    'Asks at least one thoughtful question about the role, team, training or work', 'Does not lead with salary or leave policy',
  ]),
  pool: [
    Q('why-company', 'Motivation', 'Why do you want to join {company}?', [
      'Specific facts about the company (its work, clients, products or culture)', 'Links the company to their own skills and goals', 'Goes beyond salary or brand name',
    ]),
    Q('strengths', 'Self-awareness', 'What would you say are your main strengths?', [
      'Two or three clear strengths', 'Each backed by a concrete example', 'Strengths relevant to the job',
    ]),
    Q('weakness', 'Self-awareness', 'What is one weakness you are working on?', [
      'A genuine weakness that is not critical for the role', 'Specific steps they are taking to improve', 'Avoids clichés like "I am a perfectionist" without substance',
    ]),
    Q('conflict', 'Teamwork', 'Tell me about a time you disagreed with a teammate. How did you handle it?', [
      'Clear situation and their role (STAR: situation, task, action, result)', 'What they personally did', 'A respectful resolution and the result', 'What they learned',
    ]),
    Q('failure', 'Resilience', 'Describe a time you failed at something. What did you learn from it?', [
      'A real failure, owned without blaming others', 'A concrete lesson', 'How they applied that lesson later',
    ]),
    Q('five-years', 'Goals', 'Where do you see yourself in five years?', [
      'A realistic growth path (skills, responsibility)', 'Fits with growing at this company', 'Shows a learning mindset',
    ]),
    Q('why-hire', 'Fit', 'Why should we hire you?', [
      'Matches their skills to the role', 'Gives evidence such as projects, results or internships', 'Confident without being arrogant',
    ]),
    Q('deadline', 'Pressure', 'Tell me about a time you worked under a tight deadline.', [
      'STAR structure', 'How they prioritised and planned', 'Communication with others involved', 'The outcome',
    ]),
    Q('leadership', 'Initiative', 'Describe a situation where you took the lead on something.', [
      'STAR structure', 'Initiative they took themselves', 'How they involved others', 'A clear result',
    ]),
    Q('relocate', 'Flexibility', 'Are you open to relocating to any city or working in shifts if the project needs it?', [
      'An honest, clear answer', 'Shows flexibility', 'Mentions any real constraint politely, if there is one',
    ]),
  ],
};

const MANAGERIAL = [
  Q('unrealistic-deadline', 'Situational', 'Your team lead gives you a task with a deadline you think is unrealistic. What do you do?', [
    'Clarifies the requirements first', 'Breaks the work down and estimates it', 'Tells the lead early, with options (scope, help, new date)', 'Does not silently miss the deadline',
  ]),
  Q('angry-client', 'Situational', 'A client is angry about a bug in production that affects their users. How do you respond?', [
    'Stays calm and acknowledges the impact', 'Gathers details to reproduce the issue', 'Gives a fix or workaround with a timeline and keeps them updated', 'Finds the root cause and prevents a repeat',
  ]),
  Q('teammate-mistake', 'Situational', 'Just before a release, you find that a teammate has made a serious mistake. What do you do?', [
    'Raises it with the teammate and lead promptly', 'Helps fix it rather than blaming', 'Considers delaying the release if needed', 'Suggests a check to catch it next time',
  ]),
  Q('new-technology', 'Learning', 'You are asked to work on a technology you have never used, starting next week. How do you approach it?', [
    'A learning plan using official docs, tutorials or courses', 'Builds a small prototype to learn by doing', 'Asks experienced colleagues for help', 'Sets realistic milestones and updates the lead',
  ]),
  Q('conflicting-instructions', 'Situational', 'Two senior colleagues give you conflicting instructions on the same task. What do you do?', [
    'Clarifies the conflict with both of them', 'Escalates to the lead or manager if it is not resolved', 'Gets the final decision in writing (for example, an email)',
  ]),
  Q('outside-role', 'Attitude', 'You are asked to do a task you feel is outside your role. How do you handle it?', [
    'Shows willingness and flexibility', 'Checks priorities with the manager if it affects other work', 'Sees it as a chance to learn',
  ]),
];

const SERVICE_TECH = {
  project: Q('project', 'Project', 'Walk me through your final-year project or your best project. What was your role, and what was the hardest part?', [
    'The problem and who it was for', 'The tech stack, with reasons', 'Their own contribution', 'One real challenge and how it was solved', 'The result or what they learned',
  ]),
  groups: [
    ['OOP', [
      Q('oop-pillars', 'OOP', 'Explain the four pillars of object-oriented programming with an example.', [
        'Encapsulation: keeping data private and exposing it through methods', 'Abstraction: showing only essential features and hiding details',
        'Inheritance: a class reusing another class\'s properties and methods', 'Polymorphism: one interface, many forms (overloading or overriding)', 'A real-world or code example',
      ]),
      Q('overload-override', 'OOP', 'What is the difference between method overloading and method overriding?', [
        'Overloading: same name, different parameters, in the same class; resolved at compile time',
        'Overriding: a subclass redefines a parent method with the same signature; resolved at run time', 'An example of each',
      ]),
      Q('abstract-interface', 'OOP', 'What is the difference between an abstract class and an interface?', [
        'An abstract class can have fields, constructors and implemented methods', 'An interface defines a contract that classes implement',
        'In Java, a class extends one class but can implement many interfaces', 'When to use each',
      ]),
    ]],
    ['DBMS and SQL', [
      Q('normalisation', 'DBMS', 'What is normalisation? Explain first, second and third normal form.', [
        'Purpose: reduce redundancy and update anomalies', '1NF: atomic values, no repeating groups', '2NF: no partial dependency on part of a composite key', '3NF: no transitive dependency on non-key attributes',
      ]),
      Q('keys', 'DBMS', 'Explain the difference between a primary key, a foreign key and a unique key.', [
        'Primary key: uniquely identifies a row; cannot be NULL; one per table', 'Foreign key: refers to the primary key of another table and enforces referential integrity',
        'Unique key: values must be unique, a table can have several, and it can usually hold NULL',
      ]),
      Q('joins', 'SQL', 'What are the different types of SQL joins? When would you use a left join?', [
        'Inner join: only matching rows', 'Left join: all rows from the left table plus matches (NULL where none)', 'Right and full outer joins', 'A left join example, such as customers with or without orders',
      ]),
      Q('second-highest', 'SQL', 'How would you find the second highest salary from an Employee table?', [
        'A subquery: MAX(salary) where salary is less than the overall MAX', 'Or ORDER BY salary DESC with LIMIT/OFFSET, or DENSE_RANK()', 'Handles duplicate salaries correctly',
      ]),
    ]],
    ['OS and Networks', [
      Q('process-thread', 'OS', 'What is the difference between a process and a thread?', [
        'A process is a program in execution with its own memory space', 'Threads of one process share its memory', 'Threads are lighter to create and switch', 'Shared memory means threads need synchronisation',
      ]),
      Q('deadlock', 'OS', 'What is a deadlock, and what conditions cause it?', [
        'Processes wait for each other forever', 'Four conditions: mutual exclusion, hold and wait, no preemption, circular wait', 'A way to prevent or avoid it (for example, ordering resources or the Banker\'s algorithm)',
      ]),
      Q('tcp-udp', 'Networks', 'What is the difference between TCP and UDP? Give an example use of each.', [
        'TCP: connection-oriented, reliable, ordered, with flow and congestion control', 'UDP: connectionless and faster, with no delivery guarantee', 'Examples: web pages or email over TCP; video calls, gaming or DNS over UDP',
      ]),
      Q('url-enter', 'Networks', 'What happens when you type a website address into a browser and press Enter?', [
        'DNS lookup to find the IP address', 'TCP connection (and TLS handshake for HTTPS)', 'HTTP request and server response', 'The browser renders the page',
      ]),
    ]],
    ['Coding logic', [
      Q('reverse-string', 'Coding logic', 'How would you reverse a string without a built-in reverse function? What is the time complexity?', [
        'Two pointers swapping from both ends, or building the result from the end', 'O(n) time', 'Notes that strings are immutable in Java and Python, so a char array or builder is used',
      ]),
      Q('prime-check', 'Coding logic', 'How would you check whether a number is prime, efficiently?', [
        'Handles numbers less than 2', 'Checks divisors only up to the square root', 'O(√n) time', 'Can skip even numbers after 2',
      ]),
      Q('array-linkedlist', 'Data structures', 'Compare arrays and linked lists. When would you use each?', [
        'Arrays: contiguous memory, O(1) access by index, costly inserts in the middle', 'Linked lists: O(1) insert or delete at a known node, O(n) access', 'Linked lists use extra memory for pointers', 'A sensible choice for a given use',
      ]),
    ]],
  ],
};

const PRODUCT_TECH = {
  project: Q('project-decision', 'Project', 'Pick one technical decision in your best project. What alternatives did you consider, and why did you choose the one you did?', [
    'Names real alternatives', 'Trade-offs such as performance, cost, simplicity or time', 'Evidence for the choice', 'What they would change now',
  ]),
  dsa: [
    Q('two-sum', 'Problem solving', 'Given an array and a target, how would you find two numbers that add up to the target? Start with a simple approach and then improve it.', [
      'Brute force with two loops: O(n²)', 'Hash map of seen values: O(n) time, O(n) space', 'Or sort and use two pointers: O(n log n)', 'Edge cases such as duplicates or no answer',
    ]),
    Q('linked-cycle', 'Problem solving', 'How would you detect a cycle in a linked list?', [
      'Floyd\'s slow and fast pointers', 'O(n) time and O(1) space', 'Alternative: a set of visited nodes with O(n) space',
    ]),
    Q('bfs-dfs', 'Problem solving', 'When would you use BFS instead of DFS on a graph?', [
      'BFS finds shortest paths in unweighted graphs and works level by level', 'DFS suits exploring all paths, cycle detection and topological sort', 'Memory: BFS can need more on wide graphs',
    ]),
    Q('binary-search', 'Problem solving', 'What is the time complexity of binary search, and what does it require of the data?', [
      'O(log n), because each step halves the search range', 'The data must be sorted', 'It needs random access, as in an array',
    ]),
    Q('dp', 'Problem solving', 'What is dynamic programming, and how do you recognise that a problem needs it?', [
      'Overlapping subproblems', 'Optimal substructure', 'Memoisation (top-down) versus tabulation (bottom-up)', 'An example such as coin change or longest common subsequence',
    ]),
    Q('nearly-sorted', 'Problem solving', 'Which sorting algorithm would you choose for data that is already nearly sorted, and why?', [
      'Insertion sort runs in close to O(n) on nearly sorted data', 'Adaptive algorithms such as Timsort (used by Python and Java for objects)', 'Mentions stability if relevant',
    ]),
  ],
  internals: [
    Q('hashmap', 'Internals', 'How does a hash map work internally? What happens on a collision?', [
      'A hash function maps the key to a bucket index', 'Collisions handled by chaining or open addressing', 'Load factor and resizing (rehashing)', 'Average O(1), worst case O(n)',
    ]),
    Q('lru', 'Design', 'How would you design an LRU cache with O(1) get and put?', [
      'A hash map from key to node', 'A doubly linked list ordered by recent use', 'Move a node to the front on access; evict from the back when full',
    ]),
  ],
  design: [
    Q('url-shortener', 'Design', 'At a high level, how would you design a URL shortener?', [
      'Generate a unique short code (counter with base-62, or a hash with collision checks)', 'Store the code-to-URL mapping in a database', 'Redirect by looking up the code', 'Caching for popular links and handling scale',
    ]),
    Q('hidden-tests', 'Debugging', 'Your solution passes the sample tests but fails hidden tests. How do you find the bug?', [
      'Lists edge cases: empty input, one element, very large values, negatives, duplicates', 'Checks for integer overflow and the time limit', 'Compares against a brute-force solution on random small inputs', 'Re-reads the constraints and output format',
    ]),
  ],
};

const TYPES = {
  'technical-service': {
    label: 'Technical interview', short: 'Service company technical',
    blurb: 'Your project, OOP, DBMS and SQL, OS and networks, and basic coding logic. What TCS, Infosys, Wipro and Accenture ask.',
  },
  'technical-product': {
    label: 'Technical interview', short: 'Product company technical',
    blurb: 'Talk through problems aloud, explain data structure internals and a little design. Closer to Amazon and startup rounds.',
  },
  hr: {
    label: 'HR interview', short: 'HR',
    blurb: 'Introduce yourself, strengths, teamwork stories and why the company. Practise structured (STAR) answers.',
  },
  managerial: {
    label: 'Managerial round', short: 'Managerial',
    blurb: 'Situations at work: tight deadlines, angry clients, a teammate\'s mistake. Like the TCS and Infosys managerial rounds.',
  },
};
const LENGTHS = { quick: 4, standard: 6 };
const COMPANIES = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini', 'Amazon'];
const SERVICE = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'];

// Picks the questions for one interview. rnd() returns a number in [0, 1).
function buildPlan(type, length, company, rnd = Math.random) {
  const n = LENGTHS[length] || LENGTHS.standard;
  const pick = (list, k) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, k);
  };
  const name = company || 'our company';
  const fill = (q) => ({ ...q, prompt: q.prompt.replace('{company}', name) });
  let items;
  if (type === 'hr') {
    const pool = HR.pool.filter((q) => q.key !== 'relocate' || !company || SERVICE.includes(company));
    items = [HR.intro, ...pick(pool, n - 2), HR.closing];
  } else if (type === 'managerial') {
    items = [...pick(MANAGERIAL, n - 2), HR.pool.find((q) => q.key === 'five-years'), HR.closing];
  } else if (type === 'technical-product') {
    const rest = n === 4
      ? [...pick(PRODUCT_TECH.dsa, 2), ...pick(PRODUCT_TECH.internals, 1)]
      : [...pick(PRODUCT_TECH.dsa, 3), ...pick(PRODUCT_TECH.internals, 1), ...pick(PRODUCT_TECH.design, 1)];
    items = [PRODUCT_TECH.project, ...rest];
  } else {
    // One question from each group, in a fixed order, as interviewers do.
    const third = rnd() < 0.5 ? 2 : 3; // quick version: OS/networks or coding logic, not both
    const groups = n === 4 ? SERVICE_TECH.groups.filter((g, i) => i < 2 || i === third) : SERVICE_TECH.groups;
    const extra = n === 6 ? pick(SERVICE_TECH.groups.flatMap((g) => g[1]), 20) : [];
    items = [SERVICE_TECH.project, ...groups.map((g) => pick(g[1], 1)[0])];
    for (const q of extra) { if (items.length >= n) break; if (!items.some((x) => x.key === q.key)) items.push(q); }
  }
  return items.slice(0, n).map(fill);
}

module.exports = { TYPES, LENGTHS, COMPANIES, buildPlan, HR, MANAGERIAL, SERVICE_TECH, PRODUCT_TECH };
