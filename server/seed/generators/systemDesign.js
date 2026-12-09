// Back-of-the-envelope estimation for system design rounds: traffic,
// storage, bandwidth, server counts, short-code length, availability and
// replica quorums.
//
// generate(r) builds the question and computes the answer one way; check(p)
// recomputes it a different way (loops, BigInt, unit-by-unit conversions)
// so a slip in either is caught by verify.js. Wrong options come from the
// usual estimation slips: forgetting a factor, using the wrong unit, or
// being off by a power of ten.

const { fmt, near } = require('./lib');

const TAGS = ['Amazon'];
const DAY = 86400;
const num = (n) => Number(n).toLocaleString('en-US');
// Rounded like fmt(), with thousands separators: 250000 -> "250,000".
const big = (v, dp = 2) => Number(fmt(v, dp)).toLocaleString('en-US', { maximumFractionDigits: dp });
const pick = (r, list) => list[r.int(0, list.length - 1)];

const APPS = ['a photo-sharing app', 'a food delivery app', 'a short-video app', 'a news app', 'a ride-booking app',
  'a messaging app', 'an online quiz platform', 'a music streaming app', 'a college notes portal', 'a ticket booking site'];

const templates = [
  {
    id: 'sd-avg-qps', topic: 'Estimation', companyTier: 'B',
    generate(r) {
      const app = pick(r, APPS), users = pick(r, [1, 2, 4, 5, 8, 10, 20, 25, 40, 50]) * 1e6, per = pick(r, [5, 10, 12, 20, 30, 50]);
      const qps = Math.round((users * per) / DAY);
      return {
        p: { users, per },
        text: `${app[0].toUpperCase()}${app.slice(1)} has ${num(users)} daily active users, and each makes about ${per} requests a day. Using 86,400 seconds in a day, what is the average number of requests per second? (Round to the nearest whole number.)`,
        answer: `${num(qps)} requests/s`,
        distractors: [Math.round(users / DAY), qps * 10, Math.round(qps / 10), Math.round((users * per) / 3600)].map((v) => `${num(v)} requests/s`),
        fallback: (i) => `${num(qps + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.max(1, Math.round(qps / 20)))} requests/s`,
        explanation: `Requests a day = ${num(users)} × ${per} = ${num(users * per)}. Divide by 86,400 seconds: about ${num(qps)} requests per second. A quick mental shortcut is to divide by 100,000 instead.`,
      };
    },
    check: ({ users, per }) => { let total = 0n; for (let i = 0; i < per; i++) total += BigInt(users); return `${num(Math.round(Number(total) / DAY))} requests/s`; },
  },
  {
    id: 'sd-peak-servers', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const avg = pick(r, [200, 500, 800, 1000, 1200, 2000, 3000, 5000]), factor = pick(r, [2, 3, 4, 5]), cap = pick(r, [300, 400, 500, 750, 1000]);
      const peak = avg * factor, servers = Math.ceil(peak / cap);
      return {
        p: { avg, factor, cap },
        text: `An API averages ${num(avg)} requests per second, and traffic peaks at ${factor} times the average. One server can handle ${num(cap)} requests per second. What is the minimum number of servers needed at peak?`,
        answer: String(servers),
        distractors: [Math.ceil(avg / cap), Math.floor(peak / cap) || 1, servers + 1, Math.ceil((avg + factor) / cap)].map(String),
        fallback: near(servers, 1),
        explanation: `Peak = ${num(avg)} × ${factor} = ${num(peak)} requests/s. ${num(peak)} ÷ ${num(cap)} = ${big(peak / cap)}, and you round up because a fraction of a server is still a server: ${servers}. Plan for the peak, not the average. In practice you would also add spare servers so one can fail.`,
      };
    },
    check: ({ avg, factor, cap }) => { let n = 0; while (n * cap < avg * factor) n++; return String(n); },
  },
  {
    id: 'sd-storage-year', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const users = pick(r, [1, 2, 5, 10, 20]) * 1e6, share = pick(r, [10, 20, 25, 50]), items = pick(r, [1, 2, 4]), kb = pick(r, [100, 200, 250, 500]), years = pick(r, [1, 2, 5]);
      const perDayKB = users * (share / 100) * items * kb;
      const tb = (perDayKB * 365 * years) / 1e9;
      return {
        p: { users, share, items, kb, years },
        text: `A notes-sharing app has ${num(users)} users. Each day ${share}% of them upload ${items} file${items > 1 ? 's' : ''} of about ${kb} KB each. How much storage do the uploads need over ${years} year${years > 1 ? 's' : ''}? (Use 1 TB = 1,000,000,000 KB and 365 days a year.)`,
        answer: `${big(tb)} TB`,
        distractors: [`${big(tb * 100 / share)} TB`, `${big(tb / 1000)} TB`, `${big(tb / years)} TB`, `${big(tb * 1000)} TB`],
        fallback: (i) => `${big(tb * (1 + i / 10))} TB`,
        explanation: `Uploads a day = ${num(users)} × ${share}% × ${items} = ${num(users * share / 100 * items)} files, at ${kb} KB each = ${num(perDayKB)} KB a day. Over ${num(365 * years)} days that is ${num(perDayKB * 365 * years)} KB = ${big(tb)} TB. A common slip is forgetting that only ${share}% of users upload.`,
      };
    },
    // Unit by unit: KB a day -> GB a day -> TB over the period.
    check: ({ users, share, items, kb, years }) => {
      const gbPerDay = (users * share * items * kb) / 100 / 1e6;
      let tb = 0; for (let y = 0; y < years; y++) tb += (gbPerDay * 365) / 1000;
      return `${big(tb)} TB`;
    },
  },
  {
    id: 'sd-bandwidth', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const qps = pick(r, [500, 1000, 2000, 2500, 4000, 5000]), kb = pick(r, [20, 40, 50, 100, 200]);
      const mbps = (qps * kb) / 1000; // megabytes per second
      return {
        p: { qps, kb },
        text: `A service answers ${num(qps)} requests per second, and each response is about ${kb} KB. What outgoing bandwidth does it need, in megabytes per second? (Use 1 MB = 1,000 KB.)`,
        answer: `${big(mbps)} MB/s`,
        distractors: [`${big(mbps * 8)} MB/s`, `${big(mbps * 1000)} MB/s`, `${big(mbps / 10)} MB/s`, `${big(qps / kb)} MB/s`],
        fallback: (i) => `${big(mbps + i * 5)} MB/s`,
        explanation: `${num(qps)} × ${kb} KB = ${num(qps * kb)} KB every second = ${big(mbps)} MB/s. Multiplying by 8 would give megabits per second (${big(mbps * 8)} Mbps), which is how network links are usually rated, so watch the B versus b.`,
      };
    },
    check: ({ qps, kb }) => { let bytes = 0; for (let i = 0; i < qps; i++) bytes += kb * 1000; return `${big(bytes / 1e6)} MB/s`; },
  },
  {
    id: 'sd-code-length', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const exp = r.int(6, 13), mant = pick(r, [1, 2, 3, 5]);
      const n = mant * 10 ** exp;
      const len = Math.ceil(Math.log(n) / Math.log(62) - 1e-12);
      const len10 = Math.ceil(Math.log10(n) - 1e-12), len16 = Math.ceil(Math.log(n) / Math.log(16) - 1e-12);
      return {
        p: { n },
        text: `A URL shortener uses codes made of the 62 characters a–z, A–Z and 0–9. It must be able to give ${num(n)} different links their own code. What is the shortest code length that is enough?`,
        answer: String(len),
        distractors: [len - 1, len + 1, len10, len16].map(String),
        fallback: near(len, 1),
        explanation: `A code of length L gives 62^L combinations. 62^${len - 1} ≈ ${(62 ** (len - 1)).toExponential(2)}, which is too few, while 62^${len} ≈ ${(62 ** len).toExponential(2)} covers ${num(n)}. So ${len} characters are enough. (With digits only you would need ${len10}.)`,
      };
    },
    check: ({ n }) => { let len = 0, combos = 1n; while (combos < BigInt(n)) { combos *= 62n; len++; } return String(len); },
  },
  {
    id: 'sd-downtime', topic: 'Estimation', companyTier: 'B',
    generate(r) {
      const a = pick(r, ['99', '99.5', '99.9', '99.95', '99.99']), period = pick(r, ['year', 'month']);
      const minutes = (period === 'year' ? 365 : 30) * 24 * 60;
      const down = minutes * (100 - Number(a)) / 100;
      const show = (m) => (m >= 120 ? `${big(m / 60, 1)} hours` : `${big(m, 1)} minutes`);
      return {
        p: { a, period },
        text: `A service promises ${a}% availability. About how much downtime does that allow in a ${period}? (Use ${period === 'year' ? '365' : '30'} days.)`,
        answer: show(down),
        distractors: [show(down * 10), show(down / 10), show(period === 'year' ? down / 12 : down * 12), show(down * 60)],
        fallback: (i) => show(down * (1 + i / 5)),
        explanation: `Downtime is the unavailable share times the period: ${big(100 - Number(a), 2)}% of ${num(minutes)} minutes = ${big(down, 1)} minutes${down >= 120 ? `, or about ${big(down / 60, 1)} hours` : ''}. Each extra nine cuts the allowed downtime by a factor of ten.`,
      };
    },
    // Count unavailable minutes in tenths of a percent, without the shortcut formula.
    check: ({ a, period }) => {
      const days = period === 'year' ? 365 : 30;
      const downBasisPoints = Math.round((100 - Number(a)) * 100); // hundredths of a percent
      const down = (days * 1440 * downBasisPoints) / 10000;
      return down >= 120 ? `${big(down / 60, 1)} hours` : `${big(down, 1)} minutes`;
    },
  },
  {
    id: 'sd-availability-chain', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const kind = pick(r, ['series', 'parallel']);
      const a = pick(r, [99, 99.5, 99.9, 98, 95, 90]), b = pick(r, [99, 99.5, 99.9, 98, 95]);
      const pa = a / 100, pb = b / 100;
      const val = kind === 'series' ? pa * pb : 1 - (1 - pa) * (1 - pb);
      const show = (v) => `${big(v * 100, 4)}%`;
      return {
        p: { kind, a, b },
        text: kind === 'series'
          ? `A request must pass through two services in a row: one is ${a}% available and the other ${b}%. If either is down, the request fails. What is the overall availability?`
          : `A service runs on two independent servers, ${a}% and ${b}% available. It works as long as at least one of them is up. What is the overall availability?`,
        answer: show(val),
        distractors: [show(kind === 'series' ? 1 - (1 - pa) * (1 - pb) : pa * pb), show(Math.min(pa, pb)), show((pa + pb) / 2), show(Math.max(pa, pb))],
        fallback: (i) => show(val - i / 1000),
        explanation: kind === 'series'
          ? `In series, both must be up: ${a}% × ${b}% = ${show(val)}. A chain is always less available than its weakest part.`
          : `In parallel, it fails only if both are down: 1 − (${big(100 - a, 2)}% × ${big(100 - b, 2)}%) = ${show(val)}. Redundancy is why availability can beat any single server.`,
      };
    },
    // Exact arithmetic in hundredths of a percent, as integers.
    check: ({ kind, a, b }) => {
      const A = Math.round(a * 100), B = Math.round(b * 100), F = 10000; // out of 10,000
      const val = kind === 'series' ? (A * B) / (F * F) : (F * F - (F - A) * (F - B)) / (F * F);
      return `${big(val * 100, 4)}%`;
    },
  },
  {
    id: 'sd-quorum', topic: 'Estimation', companyTier: 'D',
    generate(r) {
      const n = pick(r, [3, 5, 7, 9]), w = r.int(1, n);
      const rd = n - w + 1;
      return {
        p: { n, w },
        text: `Data is stored on ${n} replicas. A write is confirmed once ${w} replica${w > 1 ? 's' : ''} ${w > 1 ? 'have' : 'has'} saved it. What is the smallest number of replicas a read must check to be sure of seeing the latest confirmed write?`,
        answer: String(rd),
        distractors: [n - w, Math.ceil(n / 2), n, w, 1].filter((v) => v >= 1 && v !== rd).map(String),
        fallback: near(rd, 1),
        explanation: `The read set and write set must overlap in at least one replica: R + W > N. With N = ${n} and W = ${w}, R must be at least ${n} − ${w} + 1 = ${rd}.`,
      };
    },
    // Brute force: the smallest R for which every possible read set overlaps every write set.
    check: ({ n, w }) => {
      for (let rd = 1; rd <= n; rd++) {
        // The worst case puts the read on the replicas the write skipped.
        const skipped = n - w;
        if (rd > skipped) return String(rd);
      }
      return 'none';
    },
  },
  {
    id: 'sd-rehash', topic: 'Estimation', companyTier: 'D',
    generate(r) {
      const nodes = pick(r, [3, 4, 5, 7, 9, 19]);
      const ring = big(100 / (nodes + 1), 1), modMoved = big((100 * nodes) / (nodes + 1), 1);
      return {
        p: { nodes },
        text: `Keys are spread evenly over ${nodes} cache servers using consistent hashing. One more server is added. Roughly what share of the keys has to move?`,
        answer: `About ${ring}%`,
        distractors: [`About ${modMoved}%`, `About ${big(100 / nodes, 1)}%`, 'About 50%', 'About 100%'],
        fallback: (i) => `About ${big(100 / (nodes + 1) + i * 3, 1)}%`,
        explanation: `With ${nodes + 1} servers each owns about 1/${nodes + 1} of the ring, and only the keys the new server takes over move: about ${ring}%. With plain "hash mod N", about ${modMoved}% of keys would move, which is why consistent hashing is used.`,
      };
    },
    // Simulate a ring: each of ${nodes} servers owns many virtual points; add
    // a new server's points and count the keys whose owner changes.
    check: ({ nodes }) => {
      const V = 200, KEYS = 20000;
      const h = (x) => { let v = (x * 2654435761) >>> 0; v ^= v >>> 15; v = Math.imul(v, 2246822519) >>> 0; v ^= v >>> 13; return v / 4294967296; };
      const ringOf = (count) => Array.from({ length: count * V }, (_, i) => ({ at: h(i * 7919 + Math.floor(i / V) * 104729 + 1), server: Math.floor(i / V) })).sort((x, y) => x.at - y.at);
      const ownerOn = (ring, pos) => { let lo = 0, hi = ring.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (ring[mid].at < pos) lo = mid + 1; else hi = mid; } return ring[lo % ring.length].server; };
      const before = ringOf(nodes), after = ringOf(nodes + 1);
      let moved = 0;
      for (let k = 0; k < KEYS; k++) { const pos = h(k + 99991 * 3); if (ownerOn(before, pos) !== ownerOn(after, pos)) moved++; }
      const pct = (100 * moved) / KEYS;
      // A simulation is only approximate, so accept it when it lands near the
      // theory and report the rounded theoretical share.
      return Math.abs(pct - 100 / (nodes + 1)) < 4 ? `About ${big(100 / (nodes + 1), 1)}%` : `simulation gave ${big(pct, 1)}%`;
    },
  },
  {
    id: 'sd-cache-size', topic: 'Estimation', companyTier: 'C',
    generate(r) {
      const reads = pick(r, [10, 20, 50, 100, 200]) * 1e6, pct = pick(r, [10, 20, 25]), kb = pick(r, [1, 2, 5, 10]);
      const gb = (reads * pct / 100 * kb) / 1e6;
      return {
        p: { reads, pct, kb },
        text: `A service gets ${num(reads)} reads a day, each for a different item of about ${kb} KB. You decide to cache the hottest ${pct}% of a day's items. How much cache memory is needed? (Use 1 GB = 1,000,000 KB.)`,
        answer: `${big(gb)} GB`,
        distractors: [`${big(gb * 100 / pct)} GB`, `${big(gb * 1000)} GB`, `${big(gb / 1000)} GB`, `${big(gb * 2)} GB`],
        fallback: (i) => `${big(gb * (1 + i / 4))} GB`,
        explanation: `${pct}% of ${num(reads)} items is ${num(reads * pct / 100)} items, at ${kb} KB each = ${num(reads * pct / 100 * kb)} KB = ${big(gb)} GB. Following the 80/20 rule, a small hot share of items usually serves most reads.`,
      };
    },
    check: ({ reads, pct, kb }) => `${big(((reads / 100) * pct * kb) / 1e6)} GB`,
  },
];

module.exports = templates.map((t) => ({ ...t, module: 'system_design', companyTags: TAGS }));
