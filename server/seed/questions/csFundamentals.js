// CS fundamentals (OS, DBMS, networks, OOP) and pseudocode output
// questions. These match Accenture's Technical Assessment, Infosys and
// Capgemini's pseudocode sections, and the theory questions asked in
// technical interviews at every tier.
//
// Pseudocode questions carry `run()`: the same logic written in
// JavaScript. seed/verify.js runs it and checks the printed result matches
// the answer key. Conceptual questions are listed for human review.

const MASS = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'];
const PSEUDO = ['Infosys', 'Accenture', 'Capgemini'];

const theory = [
  // ---------- Operating Systems ----------
  {
    topic: 'Operating Systems', companyTier: 'A', companyTags: MASS,
    questionText: 'Which CPU scheduling algorithm can cause starvation of long processes?',
    options: ['Round Robin', 'First Come First Served', 'Shortest Job First', 'None of these'],
    correctAnswer: 'Shortest Job First',
    explanation: 'SJF always picks the shortest job, so if short jobs keep arriving, a long job may wait forever. Round Robin and FCFS give every process a turn.',
  },
  {
    topic: 'Operating Systems', companyTier: 'A', companyTags: MASS,
    questionText: 'Which of these is NOT one of the four necessary conditions for a deadlock?',
    options: ['Mutual exclusion', 'Hold and wait', 'Circular wait', 'Starvation'],
    correctAnswer: 'Starvation',
    explanation: 'The four Coffman conditions are mutual exclusion, hold and wait, no preemption and circular wait. Starvation is a separate problem where a process waits indefinitely.',
  },
  {
    topic: 'Operating Systems', companyTier: 'A', companyTags: MASS,
    questionText: 'When does a page fault occur?',
    options: [
      'When a process accesses a page that is not in main memory',
      'When main memory is completely full',
      'When two processes access the same page',
      'When the CPU cache is cleared',
    ],
    correctAnswer: 'When a process accesses a page that is not in main memory',
    explanation: 'A page fault is raised when the page a process needs is not loaded in RAM. The OS then loads it from disk, replacing another page if needed.',
  },
  {
    topic: 'Operating Systems', companyTier: 'B', companyTags: ['Infosys', 'Accenture', 'Capgemini'],
    questionText: 'What is thrashing?',
    options: [
      'The system spends more time swapping pages than executing processes',
      'A process enters an infinite loop',
      'Two processes wait on each other forever',
      'The CPU runs at 100% on one process',
    ],
    correctAnswer: 'The system spends more time swapping pages than executing processes',
    explanation: 'Thrashing happens when processes do not have enough frames, so pages are constantly swapped in and out and useful work almost stops.',
  },
  {
    topic: 'Operating Systems', companyTier: 'A', companyTags: MASS,
    questionText: 'Which of these is shared between threads of the same process?',
    options: ['Stack', 'Registers', 'Program counter', 'Heap memory'],
    correctAnswer: 'Heap memory',
    explanation: 'Threads share the code, data and heap of their process. Each thread has its own stack, registers and program counter.',
  },

  // ---------- DBMS ----------
  {
    topic: 'DBMS', companyTier: 'A', companyTags: MASS,
    questionText: 'Which normal form removes partial dependency on a composite primary key?',
    options: ['1NF', '2NF', '3NF', 'BCNF'],
    correctAnswer: '2NF',
    explanation: '2NF requires every non-key attribute to depend on the whole composite key, not just part of it. 3NF goes further and removes transitive dependencies.',
  },
  {
    topic: 'DBMS', companyTier: 'A', companyTags: MASS,
    questionText: 'Which SQL command removes a table\'s data and its structure from the database?',
    options: ['DELETE', 'TRUNCATE', 'DROP', 'REMOVE'],
    correctAnswer: 'DROP',
    explanation: 'DROP removes the table entirely. DELETE removes chosen rows, TRUNCATE removes all rows but keeps the table structure, and REMOVE is not an SQL command.',
  },
  {
    topic: 'DBMS', companyTier: 'A', companyTags: MASS,
    questionText: 'Which key uniquely identifies each row in a table and can never be NULL?',
    options: ['Primary key', 'Foreign key', 'Candidate key', 'Unique key'],
    correctAnswer: 'Primary key',
    explanation: 'A primary key must be unique and NOT NULL. A unique key also enforces uniqueness but usually allows NULL values.',
  },
  {
    topic: 'DBMS', companyTier: 'A', companyTags: MASS,
    questionText: 'Which ACID property guarantees that committed data survives a system crash?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    correctAnswer: 'Durability',
    explanation: 'Durability means once a transaction commits, its changes are permanent even after a crash, usually through write-ahead logs.',
  },
  {
    topic: 'DBMS', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Cognizant'],
    questionText: 'A table Employees has a salary column with the values 3000, 5000, 5000 and 7000. What does this query return?\nSELECT COUNT(DISTINCT salary) FROM Employees;',
    options: ['3', '4', '2', '1'],
    correctAnswer: '3',
    explanation: 'DISTINCT removes the duplicate 5000, leaving 3000, 5000 and 7000: three values.',
    check: () => String(new Set([3000, 5000, 5000, 7000]).size),
  },
  {
    topic: 'DBMS', companyTier: 'A', companyTags: MASS,
    questionText: 'Which join returns every row from the left table, with NULLs where there is no matching row in the right table?',
    options: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'],
    correctAnswer: 'LEFT JOIN',
    explanation: 'A LEFT (OUTER) JOIN keeps all left-table rows. INNER JOIN keeps only matches, and CROSS JOIN pairs every row with every row.',
  },
  {
    topic: 'DBMS', companyTier: 'B', companyTags: MASS,
    questionText: 'Which query returns the second-highest salary from the Employees table?',
    options: [
      'SELECT MAX(salary) FROM Employees WHERE salary < (SELECT MAX(salary) FROM Employees);',
      'SELECT MAX(salary) - 1 FROM Employees;',
      'SELECT salary FROM Employees ORDER BY salary DESC;',
      'SELECT SECOND(salary) FROM Employees;',
    ],
    correctAnswer: 'SELECT MAX(salary) FROM Employees WHERE salary < (SELECT MAX(salary) FROM Employees);',
    explanation: 'The subquery finds the highest salary; the outer query finds the largest salary below it. This also handles duplicate top salaries correctly. A very common interview question.',
  },

  // ---------- Computer Networks ----------
  {
    topic: 'Computer Networks', companyTier: 'A', companyTags: MASS,
    questionText: 'Which layer of the OSI model handles routing packets between different networks?',
    options: ['Data link', 'Network', 'Transport', 'Session'],
    correctAnswer: 'Network',
    explanation: 'The Network layer (layer 3) handles logical addressing (IP) and routing. Data link moves frames within one network; Transport handles end-to-end delivery.',
  },
  {
    topic: 'Computer Networks', companyTier: 'A', companyTags: MASS,
    questionText: 'Which protocol finds the MAC address for a known IP address on a local network?',
    options: ['DNS', 'ARP', 'DHCP', 'ICMP'],
    correctAnswer: 'ARP',
    explanation: 'ARP (Address Resolution Protocol) maps IP addresses to MAC addresses. DNS maps names to IPs, and DHCP assigns IPs.',
  },
  {
    topic: 'Computer Networks', companyTier: 'A', companyTags: MASS,
    questionText: 'Which statement about TCP and UDP is true?',
    options: [
      'TCP guarantees ordered delivery; UDP does not',
      'UDP is connection-oriented; TCP is not',
      'Both guarantee delivery',
      'UDP is slower than TCP because of handshakes',
    ],
    correctAnswer: 'TCP guarantees ordered delivery; UDP does not',
    explanation: 'TCP is connection-oriented with acknowledgements and ordering. UDP is connectionless with no delivery guarantee, which makes it faster for streaming and gaming.',
  },
  {
    topic: 'Computer Networks', companyTier: 'A', companyTags: MASS,
    questionText: 'What is the default port number for HTTPS?',
    options: ['80', '443', '8080', '22'],
    correctAnswer: '443',
    explanation: 'HTTPS uses port 443. HTTP uses 80, SSH uses 22, and 8080 is a common alternative HTTP port.',
  },
  {
    topic: 'Computer Networks', companyTier: 'B', companyTags: ['Infosys', 'Accenture', 'Cognizant'],
    questionText: 'How many usable host addresses are there in a /26 subnet?',
    options: ['62', '64', '30', '126'],
    correctAnswer: '62',
    explanation: 'A /26 leaves 32 − 26 = 6 host bits, so 2⁶ = 64 addresses. Two are reserved (network and broadcast), leaving 62 usable hosts.',
    check: () => String(2 ** (32 - 26) - 2),
  },

  // ---------- OOP ----------
  {
    topic: 'OOP', companyTier: 'A', companyTags: MASS,
    questionText: 'Which OOP feature lets the same method call behave differently depending on the object\'s actual class at runtime?',
    options: ['Encapsulation', 'Runtime polymorphism (method overriding)', 'Compile-time polymorphism (method overloading)', 'Abstraction'],
    correctAnswer: 'Runtime polymorphism (method overriding)',
    explanation: 'With overriding, a parent reference can point to a child object, and the child\'s version of the method runs. That decision happens at runtime.',
  },
  {
    topic: 'OOP', companyTier: 'A', companyTags: MASS,
    questionText: 'In Java, which access modifier makes a member visible only inside its own class?',
    options: ['public', 'protected', 'private', 'default (no modifier)'],
    correctAnswer: 'private',
    explanation: 'private limits access to the declaring class. default allows the same package, protected adds subclasses, and public allows everyone.',
  },
  {
    topic: 'OOP', companyTier: 'A', companyTags: MASS,
    questionText: 'Which statement about abstract classes in Java is true?',
    options: [
      'They cannot have constructors',
      'They can be instantiated with new',
      'They can have both abstract and concrete methods',
      'They can only contain abstract methods',
    ],
    correctAnswer: 'They can have both abstract and concrete methods',
    explanation: 'An abstract class can mix abstract and implemented methods and can have constructors, but it cannot be instantiated directly.',
  },
].map((q) => ({ ...q, module: 'cs_fundamentals', type: 'mcq' }));

const pseudocode = [
  {
    companyTier: 'A',
    questionText: 'What is printed?\n\nInteger a = 5, b = 3\na = a + b\nb = a - b\na = a - b\nPrint a, b',
    options: ['3 5', '5 3', '8 5', '3 8'],
    correctAnswer: '3 5',
    explanation: 'This swaps two numbers without a temporary variable. a = 8, then b = 8 − 3 = 5, then a = 8 − 5 = 3.',
    run: () => { let a = 5, b = 3; a = a + b; b = a - b; a = a - b; return `${a} ${b}`; },
  },
  {
    companyTier: 'A',
    questionText: 'What is printed?\n\nInteger sum = 0\nfor (i = 1 to 10)\n    if (i mod 3 == 0)\n        continue\n    sum = sum + i\nend for\nPrint sum',
    options: ['37', '55', '18', '40'],
    correctAnswer: '37',
    explanation: 'The loop adds 1 to 10 but skips multiples of 3. 1 + … + 10 = 55, minus 3 + 6 + 9 = 18, gives 37.',
    run: () => { let sum = 0; for (let i = 1; i <= 10; i++) { if (i % 3 === 0) continue; sum += i; } return String(sum); },
  },
  {
    companyTier: 'B',
    questionText: 'What is printed?\n\nFunction f(Integer n)\n    if (n <= 1)\n        return 1\n    return n * f(n - 2)\nEnd Function\n\nPrint f(7)',
    options: ['105', '5040', '48', '15'],
    correctAnswer: '105',
    explanation: 'f(7) = 7 × f(5) = 7 × 5 × f(3) = 7 × 5 × 3 × f(1) = 105. This is the product of odd numbers up to 7, not a full factorial.',
    run: () => { const f = (n) => (n <= 1 ? 1 : n * f(n - 2)); return String(f(7)); },
  },
  {
    companyTier: 'B',
    questionText: 'What is printed? (& is bitwise AND, | is bitwise OR)\n\nInteger x = 12, y = 10\nPrint (x & y) + (x | y)',
    options: ['22', '2', '24', '18'],
    correctAnswer: '22',
    explanation: '12 = 1100 and 10 = 1010. AND = 1000 = 8, OR = 1110 = 14, so the sum is 22. In general (x & y) + (x | y) always equals x + y.',
    run: () => String((12 & 10) + (12 | 10)),
  },
  {
    companyTier: 'A',
    questionText: 'What is printed?\n\nInteger count = 0\nfor (i = 1 to 4)\n    for (j = i to 4)\n        count = count + 1\n    end for\nend for\nPrint count',
    options: ['10', '16', '6', '8'],
    correctAnswer: '10',
    explanation: 'The inner loop runs 4, 3, 2 and 1 times as i goes from 1 to 4, so 4 + 3 + 2 + 1 = 10.',
    run: () => { let c = 0; for (let i = 1; i <= 4; i++) for (let j = i; j <= 4; j++) c++; return String(c); },
  },
  {
    companyTier: 'A',
    questionText: 'What is printed? (/ is integer division)\n\nInteger n = 1234, r = 0\nwhile (n > 0)\n    r = r * 10 + (n mod 10)\n    n = n / 10\nend while\nPrint r',
    options: ['4321', '1234', '10', '4320'],
    correctAnswer: '4321',
    explanation: 'Each step takes the last digit of n and appends it to r, so the number is reversed: 4321.',
    run: () => { let n = 1234, r = 0; while (n > 0) { r = r * 10 + (n % 10); n = Math.floor(n / 10); } return String(r); },
  },
  {
    companyTier: 'B',
    questionText: 'What is printed?\n\nInteger arr[] = {4, 1, 3, 2}\nfor (i = 0 to 2)\n    if (arr[i] > arr[i + 1])\n        swap(arr[i], arr[i + 1])\nend for\nPrint arr[3]',
    options: ['4', '2', '3', '1'],
    correctAnswer: '4',
    explanation: 'This is one pass of bubble sort. Each comparison carries the largest value seen so far to the right, so after one pass the largest element, 4, is at the last index.',
    run: () => {
      const arr = [4, 1, 3, 2];
      for (let i = 0; i <= 2; i++) if (arr[i] > arr[i + 1]) [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
      return String(arr[3]);
    },
  },
].map((q) => ({ ...q, module: 'cs_fundamentals', topic: 'Pseudocode', type: 'mcq', companyTags: PSEUDO }));

module.exports = [...theory, ...pseudocode];
