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


// System design rounds walk through ONE problem in stages, the way real
// design interviews do. Each stage is a question with its own points, so
// follow-ups and feedback stay anchored. The quick version keeps the
// stages listed in `quick`.
const D = (key, name, kind, stages, quick) => ({ key, name, kind, stages, quick });
const DESIGN = [
  D('url-shortener', 'a URL shortener like bit.ly', 'hld', [
    Q('sd-url-req', 'Requirements', "Today let's design a URL shortener like bit.ly. Before any design, what are the functional and non-functional requirements you would agree with me?", [
      'Create a short link and redirect to the long URL; optional custom alias and expiry', 'Low-latency, highly available redirects', 'Notes that reads far outnumber writes', 'Asks or states rough scale',
    ]),
    Q('sd-url-est', 'Estimation', 'Assume 100 million new links a month and 100 reads for every write. Roughly how many writes and reads per second, and how much storage over five years?', [
      'About 40 writes per second (100 M ÷ 2.6 M seconds)', 'About 4,000 reads per second', 'About 6 billion links; a few terabytes at a few hundred bytes each', 'Shows the working, rounding sensibly',
    ]),
    Q('sd-url-code', 'Core design', 'How would you generate the short code for each link so that two links never get the same code?', [
      'Counter or ID ranges converted to base 62, or hashing with a collision check', 'Code length reasoning (62^7 is in the trillions)', 'Mentions a key-generation service or pre-allocated ID ranges per server', 'Trade-off: predictable codes versus collision handling',
    ]),
    Q('sd-url-data', 'Data model', 'What would you store, and which kind of database would you pick?', [
      'Code as the key, long URL, owner, created and expiry times', 'Simple key lookups with no joins, so a key-value or NoSQL store scales well (SQL is fine at smaller scale)', 'Index on the code',
    ]),
    Q('sd-url-scale', 'Scaling', 'Traffic grows tenfold and redirects must stay fast. What changes would you make?', [
      'Cache popular codes in Redis or similar', 'Stateless app servers behind a load balancer', 'Read replicas or sharding by code', 'CDN or edge caching of redirects where possible',
    ]),
    Q('sd-url-fail', 'Trade-offs', 'Finally: how would you add click analytics without slowing redirects, and what happens if the cache goes down?', [
      'Record clicks asynchronously through a queue', 'Choice of 301 versus 302 and its effect on counting', 'Cache failure falls back to the database, which must handle the load (replicas, rate limits)',
    ]),
  ], [0, 2, 4, 5]),
  D('chat', 'a chat app like WhatsApp', 'hld', [
    Q('sd-chat-req', 'Requirements', "Let's design a chat app like WhatsApp. What features and qualities would you scope for the first version?", [
      'One-to-one and group messages, history, delivery and read ticks, online status', 'Low latency and no lost messages', 'Ordering within a chat', 'Explicitly leaves things out of scope (calls, full encryption detail)',
    ]),
    Q('sd-chat-conn', 'Core design', 'How does a message reach the receiver in real time?', [
      'Persistent WebSocket connections to chat servers', 'A session registry mapping users to the server holding their connection', 'Offline users get stored messages and a push notification',
    ]),
    Q('sd-chat-flow', 'Message flow', 'Walk me through what happens from the moment A presses send until B sees the message, including the ticks.', [
      'Server assigns an ID, stores the message, acknowledges the sender', 'Routes to the receiver\'s server; delivery and read receipts flow back', 'Retries with idempotent message IDs to avoid duplicates',
    ]),
    Q('sd-chat-store', 'Data model', 'Where and how would you store billions of messages a day?', [
      'A wide-column store such as Cassandra', 'Partitioned by chat ID and sorted by time-ordered message ID', 'Media in object storage behind a CDN, with links in messages', 'User and group data can sit in a relational database',
    ]),
    Q('sd-chat-group', 'Scaling', 'How do group messages and a huge number of online users change the design?', [
      'Fan-out of group messages to members\' connections or queues', 'Horizontal scaling of chat servers behind a load balancer', 'Limiting or batching online-status updates',
    ]),
    Q('sd-chat-fail', 'Trade-offs', 'What happens if a chat server crashes while thousands of users are connected to it?', [
      'Clients reconnect to another server, and the session registry is updated', 'Unacknowledged messages are retried from storage', 'No message is lost because it was saved before acknowledging',
    ]),
  ], [0, 1, 3, 4]),
  D('feed', 'a news feed like Instagram', 'hld', [
    Q('sd-feed-req', 'Requirements', "Let's design the home feed for an app like Instagram. What are the requirements?", [
      'Post, follow, and a feed of followed users\' posts, newest or ranked first', 'Fast feed loads; slight delay in new posts is acceptable', 'Infinite scroll',
    ]),
    Q('sd-feed-fanout', 'Core design', 'Would you build each feed when a post is written, or when the feed is read? Why?', [
      'Fan-out on write: fast reads, but expensive for accounts with millions of followers', 'Fan-out on read: cheap writes, slow reads', 'Hybrid: push for normal users, pull for celebrities',
    ]),
    Q('sd-feed-data', 'Data model', 'What tables or stores do you need?', [
      'Users, posts and follows', 'A per-user feed cache of post IDs (for example, a Redis list)', 'Photos in object storage behind a CDN',
    ]),
    Q('sd-feed-serve', 'Serving', 'How is one feed request answered, including the next page?', [
      'Read post IDs from the feed cache and merge celebrity posts', 'Fetch post details in a batch, from cache', 'Cursor-based pagination', 'Optional ranking step',
    ]),
    Q('sd-feed-scale', 'Scaling', 'What would you do to keep this working at hundreds of millions of users?', [
      'Asynchronous fan-out through queues and workers', 'Skip precomputing feeds for inactive users', 'Eventually consistent counters for likes and comments', 'Sharding of posts and feed caches',
    ]),
    Q('sd-feed-trade', 'Trade-offs', 'What consistency would you accept for the feed and for like counts, and why?', [
      'Eventual consistency is fine for feeds and counts', 'Explains user impact of short delays', 'Contrasts with data that needs strong consistency (payments, auth)',
    ]),
  ], [0, 1, 3, 4]),
  D('booking', 'a movie ticket booking system like BookMyShow', 'hld', [
    Q('sd-book-req', 'Requirements', "Let's design a movie ticket booking system like BookMyShow. What are the key requirements?", [
      'Browse shows, see seat maps, select seats, pay, get tickets', 'No double booking under any circumstances', 'Handle rushes for big releases',
    ]),
    Q('sd-book-hold', 'Core design', 'Two users select the same seat at the same moment. How does your design make sure only one gets it?', [
      'Atomic seat hold: conditional update, row lock, or Redis set-if-absent', 'Hold expires after a few minutes if payment is not done', 'Second user sees the seat as unavailable',
    ]),
    Q('sd-book-data', 'Data model', 'What entities and database would you use?', [
      'Movie, theatre, screen, show, show-seat status, booking, payment', 'Relational database for transactions', 'Seat status per show, not per screen',
    ]),
    Q('sd-book-pay', 'Payment flow', 'How do you confirm the booking around the payment gateway?', [
      'Pending booking, redirect to gateway, confirm on callback', 'Idempotent callback handling', 'Release seats on failure or timeout', 'Reconciliation for missing callbacks',
    ]),
    Q('sd-book-rush', 'Scaling', 'A blockbuster opens and traffic jumps fifty times. What helps?', [
      'Cache catalogue and seat maps', 'Virtual waiting room or queue', 'Per-user rate limits; scale booking servers', 'Database stays the source of truth for seats',
    ]),
    Q('sd-book-trade', 'Trade-offs', 'Which parts of this system need strong consistency, and which can be eventually consistent?', [
      'Seat holds, bookings and payments need strong consistency', 'Catalogue, reviews and seat-map display can lag slightly', 'Explains the reasoning',
    ]),
  ], [0, 1, 3, 4]),
  D('rate-limiter', 'an API rate limiter', 'hld', [
    Q('sd-rl-req', 'Requirements', "Let's design a rate limiter for a public API. What should it do, and where would it run?", [
      'Limit requests per user, key or IP per time window', 'Return 429 with Retry-After', 'Low added latency; works across many servers', 'Runs in the gateway or middleware',
    ]),
    Q('sd-rl-algo', 'Core design', 'Which algorithm would you use to count requests? Compare a couple of options.', [
      'Token bucket allows bursts and is cheap to store', 'Fixed window is simple but allows double at window edges', 'Sliding window log or counter is more accurate',
    ]),
    Q('sd-rl-store', 'Data model', 'Where do the counters live, and how do you keep them correct across servers?', [
      'A shared fast store such as Redis', 'Atomic operations (INCR or a Lua script)', 'TTL on keys',
    ]),
    Q('sd-rl-scale', 'Scaling', 'How does this hold up at very high traffic or across several regions?', [
      'Shard counters by key', 'Local in-memory caching for heavy users', 'Per-region limits with some acceptable overshoot',
    ]),
    Q('sd-rl-fail', 'Trade-offs', 'If Redis goes down, should the API let requests through or block them? Defend your choice.', [
      'Names fail-open and fail-closed', 'Chooses based on the risk (availability versus protection)', 'Mentions fallbacks such as local limits',
    ]),
    Q('sd-rl-client', 'Clients', 'How should a well-behaved client react when it is rate-limited?', [
      'Respect Retry-After', 'Exponential backoff with jitter', 'Avoid retrying non-idempotent operations blindly',
    ]),
  ], [0, 1, 2, 4]),
  D('parking-lot', 'a parking lot system (low-level design)', 'lld', [
    Q('ld-park-req', 'Requirements', "This is a low-level design round. Let's design a parking lot system. What questions would you ask me first?", [
      'Floors and entrances', 'Vehicle types and spot sizes', 'Fee model and payment methods', 'States assumptions clearly',
    ]),
    Q('ld-park-classes', 'Classes', 'Which classes would you create, and what does each one hold?', [
      'ParkingLot, ParkingFloor, ParkingSpot', 'Vehicle with subclasses (or a type)', 'Ticket and Payment', 'A fee calculator',
    ]),
    Q('ld-park-rel', 'Relationships', 'How are these classes related to each other?', [
      'Lot composed of floors, floors of spots', 'Spot holds zero or one vehicle; ticket links vehicle and spot', 'Vehicle inheritance',
    ]),
    Q('ld-park-flow', 'Key flows', 'Walk me through the methods for a car entering and leaving.', [
      'park: find a fitting free spot, assign, issue ticket with entry time', 'exit: calculate fee, take payment, free the spot', 'Thread-safe spot assignment',
    ]),
    Q('ld-park-patterns', 'Patterns', 'Which design patterns would you use here, and where?', [
      'Strategy for fees and spot selection', 'Factory for vehicles or spots', 'Singleton for the lot, with its testing drawback', 'Observer for display boards (optional)',
    ]),
    Q('ld-park-extend', 'Extensibility', 'Tomorrow we add electric-vehicle charging spots and reservations. What changes in your design?', [
      'New spot type or subclass with charging', 'Fee strategy change without touching other classes', 'Reservation class linked to spot and time', 'Open/closed principle',
    ]),
  ], [0, 1, 3, 4]),
  D('elevator', 'an elevator system (low-level design)', 'lld', [
    Q('ld-elev-req', 'Requirements', "This is a low-level design round. Let's design an elevator system for a building. What would you clarify first?", [
      'Number of elevators and floors', 'Hall calls versus cabin requests', 'Capacity, maintenance mode, emergency behaviour',
    ]),
    Q('ld-elev-classes', 'Classes', 'What classes would you define?', [
      'ElevatorController, Elevator, Request, Door, Buttons', 'Elevator state (idle, moving up, moving down, doors open)',
    ]),
    Q('ld-elev-sched', 'Scheduling', 'How does one elevator decide the order of its stops?', [
      'SCAN: continue in one direction serving stops, then reverse', 'Separate sets of stops above and below', 'Avoids starvation of far floors',
    ]),
    Q('ld-elev-dispatch', 'Dispatching', 'Someone presses "up" on floor 7. How does the controller pick which elevator goes?', [
      'Cost based on distance and direction', 'Prefer an elevator already moving towards the floor in the same direction', 'Strategy pattern so dispatch rules can change',
    ]),
    Q('ld-elev-state', 'Patterns', 'How would you structure the elevator\'s behaviour in different states?', [
      'State pattern with a class per state', 'Each state handles events (step, door button)', 'Avoids large switch statements',
    ]),
    Q('ld-elev-concurrency', 'Concurrency', 'Many requests arrive at once from different floors. What concurrency issues do you see?', [
      'Shared stop lists must be thread-safe', 'Controller assigns each request once', 'Use queues or locks around state changes',
    ]),
  ], [0, 1, 2, 3]),
  D('library', 'a library management system (low-level design)', 'lld', [
    Q('ld-lib-req', 'Requirements', "This is a low-level design round. Let's design a library management system. What features would you include?", [
      'Search, borrow, return, renew, reserve', 'Borrowing limits and due dates', 'Fines for late returns', 'Librarian and member roles',
    ]),
    Q('ld-lib-classes', 'Classes', 'Which classes would you create?', [
      'Book versus BookItem (copy)', 'Member and Librarian (accounts)', 'Loan, Reservation, Fine, Catalog',
    ]),
    Q('ld-lib-borrow', 'Key flows', 'Walk me through borrowing and returning a book.', [
      'Check member limit and copy availability or reservation', 'Create a loan and update copy status', 'On return: close loan, compute fine, notify the next reservation',
    ]),
    Q('ld-lib-search', 'Search', 'How would you design search by title, author or subject?', [
      'Catalog with indexes or maps by field', 'Strategy or separate methods per search type', 'Mentions a search engine for large catalogues',
    ]),
    Q('ld-lib-patterns', 'Patterns', 'Which design patterns fit here?', [
      'Observer for reservation notifications', 'Strategy for fine rules', 'Factory or builder where useful', 'Single responsibility for each class',
    ]),
    Q('ld-lib-extend', 'Extensibility', 'We now want e-books with a limit on simultaneous readers. How does your design change?', [
      'New item type (subclass or interface) for digital copies', 'Licence count instead of physical copies', 'Borrow flow stays the same through polymorphism',
    ]),
  ], [0, 1, 2, 4]),
];

// Non-technical role interviews: business process, operations, sales,
// analyst and support roles. One question from each group, then closing.
const BUSINESS = {
  groups: [
    ['Role fit', [
      Q('biz-why-role', 'Role fit', 'Why do you want a non-technical role such as operations, sales or business analysis, rather than a technical one?', [
        'A genuine reason linked to their strengths (people, process, numbers, communication)', 'Shows they understand what the role involves day to day', 'Does not sound like a fallback choice',
      ]),
      Q('biz-shift', 'Role fit', 'Process roles often involve night shifts, targets and repetitive tasks. How do you feel about that, and how would you stay accurate?', [
        'An honest, positive answer about shifts and targets', 'Concrete habits for accuracy, such as checklists or double-checking', 'Mentions learning or growth within the role',
      ]),
      Q('biz-company-work', 'Role fit', 'What do you understand about what {company} does for its clients, and where would someone in your role fit in?', [
        'Basic facts about the company\'s services and clients', 'Links the role to delivering those services', 'Shows some research rather than generic praise',
      ]),
    ]],
    ['Customer and sales', [
      Q('biz-angry-customer', 'Customer handling', 'A customer calls, very angry that a refund promised two weeks ago has not arrived. Walk me through how you would handle the call.', [
        'Listens and acknowledges the frustration without arguing', 'Apologises and gathers the order or ticket details', 'Checks the status and gives a clear next step with a time', 'Follows up and records the case',
      ]),
      Q('biz-sell-pen', 'Sales', 'Sell me this pen. You have one minute.', [
        'Asks a question about the buyer\'s needs first', 'Links features to a benefit for the buyer', 'Handles an objection or creates a reason to buy now', 'Asks for the sale',
      ]),
      Q('biz-objection', 'Sales', 'A customer says your product is too expensive compared with a competitor. How do you respond?', [
        'Acknowledges the concern rather than dismissing it', 'Asks what they are comparing', 'Explains value: quality, support, total cost or results', 'Offers an option such as a plan or trial, without running down the competitor',
      ]),
    ]],
    ['Business thinking', [
      Q('biz-sales-drop', 'Business thinking', 'Sales of a product dropped 20% last month. How would you find out why?', [
        'Clarifies the facts: which product, regions and time period', 'Splits the problem: price, competition, season, supply, marketing, product issues', 'Uses data to test each idea', 'Suggests next steps once the cause is found',
      ]),
      Q('biz-guesstimate', 'Business thinking', 'Roughly how many cups of tea are sold in your city in a day? Talk me through your estimate.', [
        'States a clear starting number, such as the city\'s population', 'Breaks it into steps (share who drink tea, cups per day, share bought outside)', 'Uses round, sensible assumptions and says them out loud', 'Reaches a final number and sanity-checks it',
      ]),
      Q('biz-excel', 'Business thinking', 'You are given a spreadsheet of 10,000 customer orders. How would you find the top five customers by spending?', [
        'Groups by customer with a pivot table or SUMIF', 'Sorts by total spend and picks the top five', 'Checks for duplicate or messy customer names', 'Mentions presenting the result clearly',
      ]),
    ]],
    ['Situations', [
      Q('biz-target-miss', 'Situational', 'Your team is behind on its monthly target with one week left. What would you do?', [
        'Finds out where the gap is and how big', 'Prioritises the highest-value actions', 'Communicates with the team lead early', 'Stays honest rather than cutting corners',
      ]),
      Q('biz-process-error', 'Situational', 'You notice that a process your team follows every day often causes errors. What would you do?', [
        'Collects examples and data on the errors', 'Suggests a specific improvement', 'Raises it with the lead through the right channel', 'Offers to help test the change',
      ]),
      Q('biz-confidential', 'Situational', 'A friend asks you for a client\'s contact details that you can see at work. What do you do?', [
        'Refuses clearly and politely', 'Explains data confidentiality and the company\'s policy', 'Would report pressure or misuse if it continued',
      ]),
    ]],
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
  'system-design': {
    label: 'System design interview', short: 'System design',
    blurb: 'One design problem in stages: requirements, estimates, core design, data, scaling and trade-offs. Includes low-level (class) design rounds. Asked by Amazon and product companies.',
  },
  'business-role': {
    label: 'Non-technical role interview', short: 'Non-technical role',
    blurb: 'Operations, sales, analyst and support roles: why this role, handling customers, business thinking and workplace situations.',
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
  } else if (type === 'business-role') {
    // Introduction, one question from each group, then closing; the quick
    // version drops two groups.
    const chosen = n === LENGTHS.quick ? pick(BUSINESS.groups, 2) : BUSINESS.groups;
    const groups = BUSINESS.groups.filter((g) => chosen.includes(g)); // keep the usual order
    items = [HR.intro, ...groups.map((g) => pick(g[1], 1)[0]), HR.closing].slice(0, n);
    if (items[items.length - 1] !== HR.closing) items[items.length - 1] = HR.closing;
  } else if (type === 'system-design') {
    const problem = pick(DESIGN, 1)[0];
    items = n === LENGTHS.quick ? problem.quick.map((i) => problem.stages[i]) : problem.stages;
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

// Interview types with a technical accuracy score in the report.
const isTechnical = (type) => type.startsWith('technical') || type === 'system-design';

module.exports = { TYPES, LENGTHS, COMPANIES, buildPlan, isTechnical, HR, MANAGERIAL, SERVICE_TECH, PRODUCT_TECH, DESIGN, BUSINESS };
