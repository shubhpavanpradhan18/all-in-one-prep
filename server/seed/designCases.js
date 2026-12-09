// System design case studies: guided walkthroughs of the classic interview
// problems. Each step asks the student to think first, then shows a model
// answer. High-level design (hld) cases end with an architecture flow;
// low-level design (lld) cases list their classes.
//
// Each case also has a few check questions. They are seeded into the
// question bank (module system_design, topic "Case Studies", subtopic =
// the case title), so answers count towards progress like any other MCQ.
//
// step(title, prompt, points): the prompt is what the student thinks about;
// points are the model answer.

const step = (title, prompt, points) => ({ title, prompt, points });
const q = (questionText, answer, wrong, explanation, companyTier = 'C') => ({ questionText, answer, wrong, explanation, companyTier });

const CASES = [
  // ======================================================== high-level design
  {
    slug: 'url-shortener', kind: 'hld', title: 'URL Shortener', level: 'Starter',
    summary: 'Turn long links into short ones, like bit.ly, and redirect quickly at very high read volume.',
    steps: [
      step('Requirements', 'What must the system do, and which qualities matter most?', [
        'Functional: create a short link for a long URL; redirect a short link to the original; optional custom alias and expiry.',
        'Non-functional: redirects must be fast (a few milliseconds) and highly available; links must never collide.',
        'Reads far outnumber writes, often 100 to 1, so design for reads.',
      ]),
      step('Estimates', 'Say 100 million new links a month. How many writes and reads per second, and how much storage over 5 years?', [
        'Writes: 100 M ÷ (30 × 86,400 s) ≈ 40 per second. With 100:1 reads, about 4,000 redirects per second.',
        'Links over 5 years: 100 M × 60 = 6 billion. At about 500 bytes each, that is about 3 TB.',
        '62^7 ≈ 3.5 trillion, so 7 characters of a–z, A–Z, 0–9 are plenty.',
      ]),
      step('API', 'Which endpoints does the service expose?', [
        'POST /api/links { longUrl, customAlias?, expiresAt? } → { shortUrl }.',
        'GET /{code} → HTTP 301 or 302 redirect to the long URL. 302 keeps every click visible to the service for analytics; 301 lets browsers cache the redirect.',
      ]),
      step('Data model', 'What do you store, and in what kind of database?', [
        'One table or collection: code (primary key), longUrl, userId, createdAt, expiresAt.',
        'Access is a simple lookup by key with no joins, so a key-value or NoSQL store scales easily; a relational database also works at this size.',
      ]),
      step('Generating codes', 'How do you produce a unique short code for each link?', [
        'Option 1: a global counter (or ranges of IDs handed to each server) converted to base 62. No collisions, but codes are guessable in order.',
        'Option 2: hash the URL (MD5 or SHA-256) and take the first 7 characters. Simple, but collisions must be checked and retried.',
        'A common answer: a key-generation service pre-creates unused codes and hands out batches, so servers never clash.',
      ]),
      step('Scale and trade-offs', 'Redirects must stay fast as traffic grows. What do you add?', [
        'A cache (Redis) in front of the database for popular codes; most clicks go to a small share of links.',
        'Stateless app servers behind a load balancer, and database replicas or sharding by code.',
        'Record click analytics asynchronously through a queue so redirects are never slowed down.',
      ]),
    ],
    flow: ['Browser', 'Load balancer', 'App servers', ['Redis cache', 'Links database', 'Analytics queue']],
    questions: [
      q('Why is a cache especially effective for a URL shortener?', 'A small share of popular links gets most of the clicks',
        ['Every link is clicked exactly the same number of times', 'Short codes cannot be stored in a database at all', 'Caches make the short codes themselves shorter'],
        'Click traffic is heavily skewed towards popular links, so caching those few codes serves most redirects from memory.'),
      q('What is the main drawback of generating codes from a simple auto-increment counter?', 'Codes are predictable, so others can guess and walk through links',
        ['Two links can easily get the same code by accident', 'The codes become far too long to be useful to anyone', 'Counters cannot be converted into base 62 strings'],
        'Sequential IDs are unique but guessable. Shuffling the ID space or adding randomness helps if links should not be enumerable.'),
      q('Which redirect status code lets the service count every click?', '302 (temporary redirect)', ['301 (permanent redirect)', '404 (not found)', '200 (OK)'],
        'Browsers cache 301 redirects and may skip the service next time. 302 sends every click through the service, so it can be counted.'),
    ],
  },
  {
    slug: 'rate-limiter', kind: 'hld', title: 'Rate Limiter', level: 'Starter',
    summary: 'Limit how many requests each user or IP can make, to protect an API from abuse and overload.',
    steps: [
      step('Requirements', 'What should the limiter do, and where should it run?', [
        'Allow up to N requests per user (or API key, or IP) per time window; reject the rest with HTTP 429 and a Retry-After header.',
        'Add almost no latency, work across many servers, and keep working if the limiter store is briefly down (usually by letting requests through).',
        'It usually runs in the API gateway or as middleware before the app code.',
      ]),
      step('Algorithm', 'Which counting algorithm would you choose, and why?', [
        'Token bucket: tokens refill at a steady rate up to a cap; each request spends one. Allows short bursts and is cheap to store (count + last refill time).',
        'Fixed window counter: simple, but allows double the limit around window edges.',
        'Sliding window log or counter: more accurate, with more memory or computation.',
      ]),
      step('Storage', 'Counts must be shared by every app server. Where do they live?', [
        'A fast shared store such as Redis, with a key per user and window, and a TTL so old keys disappear.',
        'Updates must be atomic (INCR, or a small Lua script for the token bucket) so two servers do not both read 99 and allow request 100 twice.',
      ]),
      step('Scale and trade-offs', 'What happens at very high traffic or across regions?', [
        'Shard Redis by user key; keep limits local to each region if a small amount of overshoot is acceptable.',
        'Cache recent decisions in each server\'s memory for the heaviest users to cut Redis calls.',
        'Choose fail-open (allow traffic if Redis is down) or fail-closed (block) based on what matters more: availability or protection.',
      ]),
    ],
    flow: ['Client', 'API gateway + limiter', ['Redis counters', 'App servers']],
    questions: [
      q('Why must the counter update in a shared rate limiter be atomic?', 'So two servers cannot both allow the same last request',
        ['So the counter is stored on disk instead of memory', 'So each user gets a separate Redis server to use', 'So the limit can change every second automatically'],
        'Without an atomic increment, two servers can read the same count at once and both let a request through, exceeding the limit.'),
      q('Which algorithm naturally allows short bursts while capping the long-run rate?', 'Token bucket', ['Fixed window counter', 'Round robin', 'First come, first served'],
        'Saved tokens can be spent in a burst, but the refill rate caps the average.'),
      q('What should the response to a rate-limited request usually include?', 'Status 429 and a Retry-After header', ['Status 200 with an empty body', 'Status 500 and a stack trace', 'Status 301 to another server'],
        '429 tells the client it sent too many requests, and Retry-After tells it when to try again.'),
    ],
  },
  {
    slug: 'chat-app', kind: 'hld', title: 'Chat App (like WhatsApp)', level: 'Core',
    summary: 'One-to-one and group messages delivered in real time, with history, delivery ticks and online status.',
    steps: [
      step('Requirements', 'Which features are in scope for a first version?', [
        'Functional: one-to-one and small group chats, message history, sent/delivered/read ticks, online and last-seen status.',
        'Non-functional: low latency (under a second), no lost messages, and messages appear in the right order within a chat.',
        'Out of scope for now: voice and video calls, end-to-end encryption details.',
      ]),
      step('Real-time connection', 'How does the server push a new message to the receiver instantly?', [
        'Each online client keeps a WebSocket connection to a chat server.',
        'A session service records which chat server holds each user\'s connection, so a message can be routed to the right server.',
        'If the receiver is offline, the message is stored and a push notification is sent through APNs or FCM.',
      ]),
      step('Message flow', 'Walk through what happens when A sends a message to B.', [
        'A\'s chat server gives the message an ID (time-ordered within the chat), saves it, and acknowledges A (one tick).',
        'It looks up B\'s server and forwards the message; B\'s device acknowledges (delivered, two ticks), and later sends a read receipt.',
        'Retries use the message ID, so a repeated delivery is recognised and shown once.',
      ]),
      step('Storage', 'Billions of messages a day, read mostly by recent chat. Which database fits?', [
        'A wide-column store such as Cassandra or HBase, partitioned by chat ID and sorted by message ID, makes "latest 50 messages of this chat" one fast read.',
        'User profiles and group membership can live in a relational database.',
        'Media (photos, videos) goes to object storage with a CDN; messages hold only the link.',
      ]),
      step('Groups and scale', 'How do group messages and heavy load change the design?', [
        'For a group, the server fans the message out to each member\'s connection or offline queue.',
        'Chat servers scale horizontally; a load balancer assigns new connections.',
        'Online status updates are frequent, so they are batched or sent only to people who have the chat open.',
      ]),
    ],
    flow: ['Phone app', 'Load balancer', 'Chat servers (WebSocket)', ['Session store', 'Message store (Cassandra)', 'Push notifications']],
    questions: [
      q('Why does a chat app use WebSockets rather than plain HTTP requests?', 'The server can push new messages over one open connection',
        ['WebSockets need no server at all to deliver messages', 'Plain HTTP cannot carry any text content to phones', 'WebSockets keep a copy of every message forever'],
        'A WebSocket stays open in both directions, so messages arrive the moment they are sent, without the client polling.'),
      q('How should messages be partitioned in a wide-column store for fast chat history?', 'By chat ID, sorted by a time-ordered message ID',
        ['By the sender\'s first name, in alphabetical order', 'By message length, from the shortest to the longest', 'Randomly, so every server holds part of each chat'],
        'Keeping a chat\'s messages together and sorted makes "load the latest messages" a single sequential read.'),
      q('How does the app avoid showing a message twice when a delivery is retried?', 'Each message carries a unique ID that the receiver checks',
        ['The server never retries a delivery that has failed', 'The receiver deletes every message after reading it', 'The sender waits a full day before sending again'],
        'Delivery is at-least-once, so the unique message ID lets the client drop duplicates and stay idempotent.'),
    ],
  },
  {
    slug: 'news-feed', kind: 'hld', title: 'News Feed (like Instagram)', level: 'Core',
    summary: 'Show each user a feed of recent posts from the people they follow, quickly, for hundreds of millions of users.',
    steps: [
      step('Requirements', 'What does the feed need to do?', [
        'Users post text and photos and follow others; the home feed shows followed users\' posts, newest (or ranked) first, with infinite scroll.',
        'Feed loads must be fast (under about 200 ms). A post appearing a few seconds late is acceptable.',
      ]),
      step('Fan-out choice', 'Do you build feeds when posts are written, or when feeds are read?', [
        'Fan-out on write (push): when someone posts, add the post ID to each follower\'s cached feed. Reads are instant, but a celebrity with 50 million followers causes huge writes.',
        'Fan-out on read (pull): build the feed when the user opens the app by merging recent posts of everyone they follow. Cheap writes, slow reads.',
        'Hybrid, used in practice: push for normal users, pull for celebrities at read time, and merge the two.',
      ]),
      step('Data model', 'What are the main tables and caches?', [
        'Users, Posts (postId, authorId, text, mediaUrl, createdAt) and Follows (followerId, followeeId).',
        'A feed cache per user (for example, a Redis list of the latest few hundred post IDs).',
        'Photos go to object storage behind a CDN.',
      ]),
      step('Serving the feed', 'How does a feed request get answered?', [
        'Read post IDs from the user\'s feed cache, merge in recent celebrity posts, then fetch post details (cached too) in one batch.',
        'Paginate with a cursor (the last post\'s time or ID) for infinite scroll.',
        'Ranking can reorder the candidates by likes, closeness and recency.',
      ]),
      step('Scale and trade-offs', 'What would you watch out for?', [
        'Fan-out work runs asynchronously through queues and workers.',
        'Inactive users\' feeds need not be precomputed; build them on demand.',
        'Like and comment counts are eventually consistent and can be counted asynchronously.',
      ]),
    ],
    flow: ['App', 'Load balancer', 'Feed service', ['Feed cache (Redis)', 'Posts database', 'Fan-out queue + workers', 'CDN for photos']],
    questions: [
      q('Why is pure fan-out on write a problem for celebrity accounts?', 'One post must be written into millions of followers\' feeds',
        ['Celebrities are not allowed to post photos at all', 'Their followers cannot read a feed from a cache', 'Their posts are never stored in the database'],
        'Pushing to every follower is fine for most users but explodes for accounts with millions of followers, so those are pulled at read time.'),
      q('What does the hybrid feed approach do?', 'Pushes normal users\' posts and pulls celebrity posts when feeds are read',
        ['Pulls every post from every user when a feed loads', 'Pushes every post to every user on the platform', 'Shows only posts from celebrities in all feeds'],
        'It combines cheap reads for most posts with bounded write cost for very popular accounts.'),
      q('Which pagination suits an infinite-scroll feed where new posts keep arriving?', 'A cursor based on the last post seen', ['A page number with a fixed offset', 'Loading the whole feed at once', 'Reloading from the top every time'],
        'Offsets shift when new posts are inserted, causing repeats or gaps; a cursor continues exactly where the user stopped.'),
    ],
  },
  {
    slug: 'notification-system', kind: 'hld', title: 'Notification System', level: 'Core',
    summary: 'Send push, SMS and email notifications reliably for many services, without spamming users.',
    steps: [
      step('Requirements', 'What does a shared notification service provide?', [
        'Other services call one API to notify a user by push, SMS or email, now or at a scheduled time.',
        'Respect user preferences and opt-outs, avoid duplicates, retry failures, and track delivery.',
        'Soft real time: seconds of delay are fine, losing an OTP or payment alert is not.',
      ]),
      step('Flow', 'Trace a notification from the calling service to the user\'s phone.', [
        'The service calls POST /notify { userId, type, templateId, data }.',
        'The notification service checks preferences and rate limits, renders the template, and puts a job on the queue for that channel.',
        'Channel workers call the providers (FCM/APNs for push, an SMS gateway, an email service) and record the result.',
      ]),
      step('Reliability', 'How do you make sure nothing is lost or sent twice?', [
        'Durable queues; workers acknowledge a job only after the provider accepts it.',
        'Retries with exponential backoff; jobs that keep failing go to a dead-letter queue.',
        'An idempotency key per notification so a retry never sends a second SMS.',
      ]),
      step('Scale and priorities', 'How do you stop a marketing blast from delaying OTPs?', [
        'Separate queues (or priorities) per channel and per type, so critical messages skip ahead.',
        'Per-user limits and quiet hours stop spam; marketing sends are spread over time.',
        'Workers scale out based on queue length.',
      ]),
    ],
    flow: ['Calling services', 'Notification API', ['Preferences + templates', 'Priority queues'], 'Channel workers', ['Push (FCM/APNs)', 'SMS gateway', 'Email service']],
    questions: [
      q('Why do notification systems keep separate queues for OTPs and marketing messages?', 'So a big marketing send cannot delay urgent messages',
        ['Because OTPs must be sent by email only', 'Because marketing messages cannot be queued', 'So that OTPs are sent twice for safety'],
        'Isolating critical traffic in its own queue or priority keeps one-time passwords fast even during a large campaign.'),
      q('What prevents a retried job from sending the same SMS twice?', 'An idempotency key checked before sending',
        ['A longer timeout on the SMS gateway', 'Sending every SMS from two providers', 'Deleting the user\'s phone number afterwards'],
        'The worker records each notification\'s key and skips any job whose key was already sent.'),
      q('Where do jobs go after failing many times?', 'A dead-letter queue for inspection', ['Straight back to the front of the queue', 'Into the user\'s email inbox', 'Nowhere; they are deleted at once'],
        'Parking repeated failures in a dead-letter queue keeps the main queue moving and lets engineers fix and replay them.'),
    ],
  },
  {
    slug: 'video-streaming', kind: 'hld', title: 'Video Streaming (like YouTube)', level: 'Advanced',
    summary: 'Upload, process and stream videos smoothly to millions of viewers on any network.',
    steps: [
      step('Requirements', 'What are the core features and qualities?', [
        'Upload videos, watch them with smooth playback, search, and see view counts.',
        'Playback must start fast and adapt to slow networks; storage and bandwidth are the biggest costs.',
      ]),
      step('Upload pipeline', 'What happens after a creator uploads a video?', [
        'The raw file goes straight to object storage (using a pre-signed URL, so it does not pass through app servers).',
        'A queue triggers transcoding workers that produce several resolutions (240p to 1080p and up) and split each into short segments.',
        'Thumbnails and metadata are generated, and the video is marked ready.',
      ]),
      step('Playback', 'How does the player stream smoothly on changing networks?', [
        'Adaptive bitrate streaming (HLS or DASH): the player downloads a manifest, then small segments, switching resolution as bandwidth changes.',
        'Segments are served from a CDN close to the viewer, so most traffic never reaches the origin.',
      ]),
      step('Data and scale', 'What else needs care at scale?', [
        'Metadata (title, owner, status) in a database; search through a search index such as Elasticsearch.',
        'View counts are high-volume writes: batch them through a queue and counters rather than updating a row on every view.',
        'Popular videos are cached widely on the CDN; rarely watched ones can live in cheaper storage.',
      ]),
    ],
    flow: ['Creator upload', 'Object storage (raw)', 'Transcoding workers', 'Object storage (segments)', 'CDN', 'Viewer\'s player'],
    questions: [
      q('Why are videos transcoded into several resolutions?', 'So the player can switch quality to match the viewer\'s bandwidth',
        ['So each video takes up less total storage space', 'So videos can only be watched on desktop computers', 'So search results load faster for every user'],
        'Adaptive bitrate streaming needs the same video at several bitrates, split into segments, to adjust quality on the fly.'),
      q('Why do uploads often go directly to object storage with a pre-signed URL?', 'Large files skip the app servers, which saves their bandwidth and memory',
        ['Object storage can play the video instantly', 'App servers are not able to receive any files', 'It makes the uploaded video file much smaller'],
        'A pre-signed URL lets the client upload straight to storage securely, keeping heavy traffic off the application tier.'),
      q('What serves most of the video bytes to viewers?', 'A CDN', ['The metadata database', 'The transcoding workers', 'The search index'],
        'CDN edge servers cache segments near viewers, handling the vast majority of streaming traffic.', 'B'),
    ],
  },
  {
    slug: 'ticket-booking', kind: 'hld', title: 'Movie Ticket Booking (like BookMyShow)', level: 'Advanced',
    summary: 'Browse shows and book seats without ever selling the same seat twice, even during a rush.',
    steps: [
      step('Requirements', 'What must booking guarantee?', [
        'Browse cities, movies, theatres and shows; see a live seat map; pick seats; pay; get a ticket.',
        'No double booking, ever. Browsing must be fast; booking must be correct even when thousands try at once for a big release.',
      ]),
      step('Holding seats', 'Two users pick the same seat at the same moment. What happens?', [
        'Selecting seats creates a temporary hold (for example, 10 minutes) recorded atomically: only one hold can succeed for a seat.',
        'Use a database transaction with row locks or a conditional update ("set held_by = me where seat is free"), or an atomic set in Redis with a TTL.',
        'If payment does not finish before the hold expires, the seats are released.',
      ]),
      step('Data model', 'Which entities do you store?', [
        'Movie, Theatre, Screen, Show (movie + screen + time), ShowSeat (show, seat, status: free/held/booked, heldUntil), Booking, Payment.',
        'Booking data needs transactions, so a relational database is a natural fit.',
      ]),
      step('Payment and confirmation', 'How do you confirm a booking safely?', [
        'Create the booking as pending, send the user to the payment gateway, and confirm on its callback (webhook).',
        'The callback is idempotent: a repeated callback does not book twice or charge twice.',
        'On success, mark seats booked in one transaction; on failure or timeout, release them.',
      ]),
      step('Handling a rush', 'A blockbuster opens and traffic jumps 50 times. What helps?', [
        'Cache the read-heavy parts (movies, shows, seat maps refreshed every few seconds).',
        'A virtual waiting room or queue in front of booking smooths the spike.',
        'Rate-limit per user and scale booking servers horizontally; the database stays the source of truth for seats.',
      ]),
    ],
    flow: ['App', 'Load balancer', ['Catalogue service + cache', 'Booking service'], 'Bookings database (transactions)', 'Payment gateway'],
    questions: [
      q('What stops two users from booking the same seat?', 'An atomic hold on the seat, so only one user can get it',
        ['Showing every seat as booked until the show starts', 'Letting both pay and cancelling one booking later', 'Allowing one user to book at a time in each city'],
        'A conditional update or lock makes the hold all-or-nothing: the second user sees the seat as taken.'),
      q('Why do seat holds have a timeout?', 'So seats are released if the user never finishes paying',
        ['So the cinema can raise the price of each seat', 'So the database can delete old movies faster', 'So users must always book within one second'],
        'Without expiry, abandoned holds would block seats forever.'),
      q('Why must the payment callback handler be idempotent?', 'Gateways can send the same callback more than once',
        ['Callbacks are always sent to the wrong server', 'Payments are made again every day automatically', 'It makes the payment page load more quickly'],
        'Repeated callbacks are normal; handling them idempotently avoids double bookings or double charges.'),
    ],
  },

  // ======================================================== low-level design
  {
    slug: 'parking-lot', kind: 'lld', title: 'Parking Lot', level: 'Starter',
    summary: 'The most common low-level design question: floors, spots of different sizes, tickets and payment.',
    steps: [
      step('Requirements', 'Which questions would you ask first?', [
        'How many floors and entrances? Which vehicle types (bike, car, truck) and spot sizes?',
        'How is the fee charged (hourly, flat), and how is it paid (cash, card, UPI)?',
        'Should the display show free spots per floor? Assume: several floors, three vehicle types, hourly fee.',
      ]),
      step('Core classes', 'Name the main classes and what each one knows.', [
        'ParkingLot (floors, entrance and exit gates), ParkingFloor (spots), ParkingSpot (id, size, current vehicle).',
        'Vehicle (abstract: number plate, size) with Bike, Car, Truck.',
        'Ticket (id, vehicle, spot, entry time), Payment, and a FeeCalculator.',
      ]),
      step('Relationships', 'How do the classes relate?', [
        'ParkingLot is composed of ParkingFloors, which are composed of ParkingSpots (they do not exist on their own).',
        'A ParkingSpot holds zero or one Vehicle; a Ticket links one Vehicle to one Spot.',
        'Car, Bike and Truck inherit from Vehicle.',
      ]),
      step('Key flows', 'Write the entry and exit flows in a few lines.', [
        'park(vehicle): find the nearest free spot of a fitting size → mark it occupied → issue a Ticket with the entry time.',
        'exit(ticket): fee = feeCalculator.calculate(ticket, now) → take payment → free the spot → open the gate.',
        'Spot assignment must be thread-safe, since several entrances can try for the same spot.',
      ]),
      step('Patterns and extensions', 'Which patterns help, and how would you extend the design?', [
        'Strategy for fee rules (hourly, weekend, EV charging) and for spot-finding (nearest, by floor).',
        'Factory to create the right Vehicle or spot type; Singleton is sometimes used for ParkingLot (mention its testing drawback).',
        'Adding EV spots or a reservation feature should mean new classes, not edits everywhere.',
      ]),
    ],
    classes: [
      { name: 'ParkingLot', fields: ['floors: List<ParkingFloor>', 'gates: List<Gate>'], methods: ['park(vehicle): Ticket', 'exit(ticket): Payment'] },
      { name: 'ParkingFloor', fields: ['number', 'spots: List<ParkingSpot>'], methods: ['findFreeSpot(size): ParkingSpot'] },
      { name: 'ParkingSpot', fields: ['id', 'size', 'vehicle: Vehicle?'], methods: ['isFree()', 'assign(vehicle)', 'release()'] },
      { name: 'Vehicle', kind: 'abstract', fields: ['plate', 'size'], methods: [] },
      { name: 'Ticket', fields: ['id', 'vehicle', 'spot', 'entryTime'], methods: [] },
      { name: 'FeeCalculator', kind: 'interface', fields: [], methods: ['calculate(ticket, exitTime): amount'] },
    ],
    questions: [
      q('Which class should calculate the parking fee so that pricing rules can change easily?', 'A FeeCalculator strategy that the lot uses',
        ['The Vehicle class, using its own number plate', 'The ParkingSpot class, using its spot number', 'The Gate class, using the time it opened'],
        'A separate strategy keeps pricing in one place and lets new rules be swapped in without touching other classes.'),
      q('Why must spot assignment be thread-safe?', 'Two entrances could assign the same free spot at once',
        ['Vehicles can only enter the lot one per day', 'The ticket printer can only print one ticket', 'Floors are added while cars are parking'],
        'Concurrent entries racing for one spot need a lock or atomic check-and-assign.'),
      q('ParkingFloor and ParkingSpot have which relationship?', 'Composition: spots belong to their floor', ['Inheritance: a spot is a kind of floor', 'No relationship at all', 'Aggregation only through Vehicle'],
        'Spots are part of a floor and do not exist without it.', 'B'),
    ],
  },
  {
    slug: 'library-management', kind: 'lld', title: 'Library Management System', level: 'Starter',
    summary: 'Members borrow and return books, with copies, due dates, reservations and fines.',
    steps: [
      step('Requirements', 'What does the system handle?', [
        'Search books by title, author or subject; members borrow up to a limit (say 5) for 14 days; return; renew; reserve a book that is out.',
        'Fines for late returns; librarians add and remove books.',
      ]),
      step('Core classes', 'Which classes do you need?', [
        'Book (ISBN, title, authors) and BookItem (one physical copy: barcode, status, due date). One Book has many BookItems.',
        'Member and Librarian (both Accounts), Loan (member, bookItem, issueDate, dueDate), Reservation, Fine.',
        'A Catalog for searching.',
      ]),
      step('Key flows', 'Describe borrowing and returning.', [
        'borrow(member, bookItem): check the member\'s limit and that the copy is available and not reserved for someone else → create a Loan → set status to loaned.',
        'return(bookItem): close the Loan; if late, create a Fine; if someone reserved the book, hold the copy and notify them.',
      ]),
      step('Patterns and extensions', 'Where do patterns fit?', [
        'Observer to notify members when a reserved book becomes available.',
        'Strategy for fine rules (per day, capped) and search (by title, author).',
        'Separating Book from BookItem lets one title have many copies with different states.',
      ]),
    ],
    classes: [
      { name: 'Book', fields: ['isbn', 'title', 'authors'], methods: [] },
      { name: 'BookItem', fields: ['barcode', 'book: Book', 'status', 'dueDate'], methods: ['checkout(member)', 'checkin()'] },
      { name: 'Member', fields: ['id', 'name', 'loans: List<Loan>'], methods: ['canBorrow(): boolean'] },
      { name: 'Loan', fields: ['member', 'item', 'issueDate', 'dueDate'], methods: ['isOverdue(today)'] },
      { name: 'Catalog', fields: [], methods: ['searchByTitle(q)', 'searchByAuthor(q)'] },
    ],
    questions: [
      q('Why separate Book from BookItem?', 'One title can have many physical copies, each with its own status',
        ['A book cannot have both a title and an author', 'Each copy of a book needs a different ISBN', 'Members are only allowed to borrow titles, not copies'],
        'Book holds shared details (ISBN, title); BookItem tracks each copy\'s barcode, status and due date.'),
      q('Which pattern fits "tell members when a reserved book comes back"?', 'Observer', ['Singleton', 'Adapter', 'Builder'],
        'Members waiting for a book subscribe and are notified when its state changes.', 'B'),
      q('Where should the rule "a member may hold at most 5 loans" be checked?', 'When a loan is created, using the member\'s current loans',
        ['When the book is first added to the catalog', 'When the member\'s account is deleted', 'Only once a year during the library audit'],
        'The borrowing flow checks the member\'s active loans before creating a new one.'),
    ],
  },
  {
    slug: 'elevator-system', kind: 'lld', title: 'Elevator System', level: 'Core',
    summary: 'Several elevators serving many floors, answering hall and cabin requests efficiently.',
    steps: [
      step('Requirements', 'What should the system support?', [
        'N elevators and M floors; up and down buttons on each floor (hall calls); floor buttons inside each cabin.',
        'Move efficiently, open and close doors, respect a weight limit, and handle maintenance mode.',
      ]),
      step('Core classes', 'Which classes model this?', [
        'ElevatorController (assigns hall calls), Elevator (current floor, direction, state, stops), Request (floor, direction), Door, Button.',
        'States: Idle, MovingUp, MovingDown, DoorsOpen, Maintenance.',
      ]),
      step('Scheduling', 'How does an elevator choose the order of its stops?', [
        'SCAN (the "elevator algorithm"): keep moving in one direction, serving stops on the way, then reverse.',
        'Keep two sorted sets of stops: those above (served going up) and those below (served going down).',
        'For a hall call, the controller picks the elevator with the lowest cost: one already moving towards the floor in the same direction, or the nearest idle one.',
      ]),
      step('Patterns and extensions', 'Which patterns keep this clean?', [
        'State pattern for the elevator\'s behaviour in each state.',
        'Strategy for the dispatching algorithm, so it can be swapped (nearest car, zoning for peak hours).',
        'Observer so floor displays update when an elevator moves.',
      ]),
    ],
    classes: [
      { name: 'ElevatorController', fields: ['elevators: List<Elevator>', 'strategy: DispatchStrategy'], methods: ['handleHallCall(floor, direction)'] },
      { name: 'Elevator', fields: ['id', 'currentFloor', 'direction', 'state: ElevatorState', 'upStops', 'downStops'], methods: ['addStop(floor)', 'step()'] },
      { name: 'DispatchStrategy', kind: 'interface', fields: [], methods: ['choose(elevators, request): Elevator'] },
      { name: 'ElevatorState', kind: 'interface', fields: [], methods: ['onStep(elevator)', 'onDoorButton(elevator)'] },
      { name: 'Request', fields: ['floor', 'direction'], methods: [] },
    ],
    questions: [
      q('Which scheduling idea does a single elevator usually follow?', 'Keep going in one direction serving stops, then reverse (SCAN)',
        ['Always serve the oldest request first, wherever it is', 'Return to the ground floor after every single stop', 'Pick the next stop at random to share time fairly'],
        'SCAN avoids zig-zagging and gives every floor a bounded wait.'),
      q('Which class should decide which elevator answers a hall call?', 'The ElevatorController, using a dispatch strategy', ['The Button that was pressed', 'The Door of the nearest elevator', 'The Request object itself'],
        'Only the controller sees every elevator\'s position and direction.', 'B'),
      q('Which pattern replaces a large switch on Idle, MovingUp, MovingDown and DoorsOpen?', 'State', ['Factory', 'Adapter', 'Singleton'],
        'Each state becomes a class that handles events its own way.', 'B'),
    ],
  },
  {
    slug: 'vending-machine', kind: 'lld', title: 'Vending Machine', level: 'Core',
    summary: 'Select a product, insert money, get the item and change, with correct behaviour in every state.',
    steps: [
      step('Requirements', 'What does the machine do?', [
        'Show products with prices and stock; accept coins and notes; let the user select a product; dispense it and return change; allow cancel with refund.',
        'Refuse when out of stock or when exact change cannot be given; an admin refills stock and cash.',
      ]),
      step('Core classes', 'Which classes are needed?', [
        'VendingMachine (inventory, cash box, current state, balance), Product, Inventory (slot → product and count), Coin or Denomination, and a ChangeMaker.',
        'States: Idle, HasMoney, Dispensing, OutOfService.',
      ]),
      step('State behaviour', 'What should each button do in each state?', [
        'Idle: inserting money moves to HasMoney; selecting a product just shows its price.',
        'HasMoney: more money adds to the balance; select checks stock and balance, then moves to Dispensing; cancel refunds and returns to Idle.',
        'Dispensing: ignore input, release the item and change, then return to Idle.',
      ]),
      step('Change and extensions', 'How is change computed, and what patterns apply?', [
        'Greedy (largest denomination first) works for standard coin systems; check availability so you never promise change you cannot give.',
        'State pattern for the machine\'s modes; Strategy for payment types (cash, card, UPI) added later.',
      ]),
    ],
    classes: [
      { name: 'VendingMachine', fields: ['inventory', 'cashBox', 'state: MachineState', 'balance'], methods: ['insert(money)', 'select(slot)', 'cancel()'] },
      { name: 'MachineState', kind: 'interface', fields: [], methods: ['insert(m, money)', 'select(m, slot)', 'cancel(m)'] },
      { name: 'Inventory', fields: ['slots: Map<slot, Product+count>'], methods: ['isAvailable(slot)', 'take(slot)'] },
      { name: 'Product', fields: ['name', 'price'], methods: [] },
      { name: 'ChangeMaker', fields: ['coins: Map<value, count>'], methods: ['makeChange(amount): List<Coin>?'] },
    ],
    questions: [
      q('Why does a vending machine design suit the State pattern?', 'The same button must behave differently depending on the machine\'s mode',
        ['The machine has only one button for every action', 'Each product needs its own class with a price', 'The machine must be created only once in a program'],
        'Insert, select and cancel mean different things in Idle, HasMoney and Dispensing, so each state gets its own class.'),
      q('Before accepting a selection, what must the machine check besides the balance?', 'That the product is in stock and change can be given',
        ['That the user has inserted only notes, never coins', 'That the product name is shorter than ten letters', 'That no other machine is selling the same product'],
        'Selling without stock or without the right change would leave the user short.'),
      q('Pressing cancel while in HasMoney should…', 'Refund the balance and return to Idle', ['Dispense a random product', 'Keep the money and stay in HasMoney', 'Switch the machine off'],
        'Cancel is a promise to give the inserted money back.', 'B'),
    ],
  },
  {
    slug: 'expense-sharing', kind: 'lld', title: 'Expense Sharing (like Splitwise)', level: 'Advanced',
    summary: 'Friends add shared expenses split in different ways, and see who owes whom, with as few payments as possible.',
    steps: [
      step('Requirements', 'Which features matter?', [
        'Users and groups; add an expense paid by one person and split equally, by exact amounts or by percentages.',
        'Show each user\'s balances and a simplified "who pays whom" list; record settlements.',
      ]),
      step('Core classes', 'How do you model expenses and splits?', [
        'User, Group, Expense (payer, amount, description, splits), Split (abstract: user, amount) with EqualSplit, ExactSplit and PercentSplit.',
        'A BalanceSheet storing, for each pair of users, the net amount owed.',
      ]),
      step('Validation and balances', 'What must be checked when an expense is added?', [
        'Exact splits must add up to the total; percentages must add up to 100.',
        'Equal splits must handle rounding (for example, ₹100 split three ways: one person gets the extra paisa).',
        'Adding an expense updates the net balance between the payer and each participant.',
      ]),
      step('Simplifying debts', 'How do you reduce the number of payments?', [
        'Compute each person\'s net balance (paid minus owed). Then repeatedly match the largest creditor with the largest debtor and settle the smaller amount.',
        'This greedy method settles everyone in at most n − 1 payments.',
      ]),
    ],
    classes: [
      { name: 'Expense', fields: ['id', 'paidBy: User', 'amount', 'splits: List<Split>'], methods: ['validate()'] },
      { name: 'Split', kind: 'abstract', fields: ['user', 'amount'], methods: [] },
      { name: 'ExactSplit / EqualSplit / PercentSplit', fields: ['percent (PercentSplit only)'], methods: [] },
      { name: 'BalanceSheet', fields: ['net: Map<pair of users, amount>'], methods: ['apply(expense)', 'simplify(): List<Payment>'] },
      { name: 'Group', fields: ['name', 'members', 'expenses'], methods: ['addExpense(expense)'] },
    ],
    questions: [
      q('An expense of ₹900 is split by percentages 50, 30 and 10. What should happen?', 'Reject it, because the percentages add up to 90, not 100',
        ['Accept it and let the payer cover the missing part', 'Accept it and split the remainder at random', 'Round every share up to the nearest ₹100'],
        'Validation must ensure percentages total 100 (and exact splits total the amount) before balances change.'),
      q('How can debts be settled in few payments?', 'Match the biggest creditor with the biggest debtor repeatedly, using net balances',
        ['Make everyone pay the group admin first, then pay out', 'Settle each expense separately in the order added', 'Ask each person to pay everyone an equal amount'],
        'Working from net balances, the greedy matching settles a group in at most n − 1 payments.'),
      q('Why model EqualSplit, ExactSplit and PercentSplit as subclasses of Split?', 'Each split type validates and computes amounts its own way behind one interface',
        ['Because Java does not allow a class to have numbers', 'So that each expense can only ever have one person', 'So the balance sheet does not need to store anything'],
        'Polymorphism lets an Expense treat all splits the same, and new split types can be added without changing it.'),
    ],
  },
];

// Seeded shuffle so option order is fixed but the answer moves around.
function seededShuffle(list, seed) {
  const a = [...list]; let s = seed;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807 + 11) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const questions = CASES.flatMap((c, ci) => c.questions.map((x, qi) => ({
  module: 'system_design',
  type: 'mcq',
  topic: 'Case Studies',
  subtopic: c.title,
  companyTier: x.companyTier,
  companyTags: ['Amazon'],
  questionText: x.questionText,
  options: seededShuffle([x.answer, ...x.wrong], ci * 53 + qi * 7 + 5),
  correctAnswer: x.answer,
  explanation: x.explanation,
})));

module.exports = { CASES, questions };
