// Placement cell logic with no database or HTTP: batch names, the readiness
// score, student rows and CSV export. Kept pure so it can be unit tested.

const MODULES = ['aptitude', 'dsa', 'cs_fundamentals', 'code_reading', 'system_design'];
const COVERAGE_MIN = 10;      // answers in a module before it counts as "practised"
const ACCURACY_FULL_AT = 20;  // answers before practice accuracy counts in full
const INACTIVE_DAYS = 7;

// Students type their batch freely ("MCA 2025–27", "mca 2025-27 "). Grouping
// uses one spelling: spaces collapsed, dashes made plain, letters upper case.
function normalizeBatch(raw) {
  const s = String(raw || '').replace(/[‐-―]/g, '-').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim().toUpperCase();
  return s;
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : null);
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

// Readiness from 0 to 100, from four parts the student can see and improve:
//   practice accuracy  35  (scaled down until they have 20 answers)
//   module coverage    15  (modules with 10+ answers, out of five)
//   mock tests         30  (average of the latest three, in %)
//   mock interviews    20  (average of the latest three overall scores, out of 10)
// A part the student hasn't done yet scores 0: not having taken a mock test
// really does mean being less ready. Returns the parts too, so the
// dashboard can show why a score is low.
const WEIGHTS = { practice: 35, coverage: 15, mocks: 30, interviews: 20 };
function readiness({ attempts = 0, correct = 0, modulesPractised = 0, mockPcts = [], interviewScores = [] }) {
  const practice = attempts ? (correct / attempts) * Math.min(1, attempts / ACCURACY_FULL_AT) : 0;
  const coverage = Math.min(1, modulesPractised / MODULES.length);
  const mocks = mockPcts.length ? avg(mockPcts.slice(0, 3)) / 100 : 0;
  const interviews = interviewScores.length ? avg(interviewScores.slice(0, 3)) / 10 : 0;
  const parts = {
    practice: Math.round(practice * WEIGHTS.practice),
    coverage: Math.round(coverage * WEIGHTS.coverage),
    mocks: Math.round(mocks * WEIGHTS.mocks),
    interviews: Math.round(interviews * WEIGHTS.interviews),
  };
  const score = Math.min(100, parts.practice + parts.coverage + parts.mocks + parts.interviews);
  return { score, band: bandFor(score), parts };
}

function bandFor(score) {
  if (score >= 75) return 'On track';
  if (score >= 50) return 'Building';
  if (score >= 25) return 'Early';
  return 'Not started';
}
const BANDS = ['On track', 'Building', 'Early', 'Not started'];

// One row per student from per-user stats gathered by the controller.
//   attempts: Map userId -> { byModule: { module: { total, correct } }, last }
//   mocks: Map userId -> [{ pct, finishedAt, testName }] newest first
//   interviews: Map userId -> [{ overall, verdict, finishedAt }] newest first
function studentRow(user, { attempts, mocks, interviews }, now = new Date()) {
  const id = String(user._id);
  const a = attempts.get(id) || { byModule: {}, last: null };
  const m = mocks.get(id) || [];
  const iv = interviews.get(id) || [];
  let total = 0, correct = 0, modulesPractised = 0;
  const modules = {};
  for (const mod of MODULES) {
    const s = a.byModule[mod] || { total: 0, correct: 0 };
    total += s.total; correct += s.correct;
    if (s.total >= COVERAGE_MIN) modulesPractised++;
    modules[mod] = { total: s.total, accuracyPct: pct(s.correct, s.total) };
  }
  const lastTimes = [a.last, m[0]?.finishedAt, iv[0]?.finishedAt].filter(Boolean).map((d) => new Date(d).getTime());
  const lastActive = lastTimes.length ? new Date(Math.max(...lastTimes)) : null;
  const idleDays = lastActive ? Math.floor((now - lastActive) / 86400000) : null;
  const r = readiness({ attempts: total, correct, modulesPractised, mockPcts: m.map((x) => x.pct), interviewScores: iv.map((x) => x.overall) });
  return {
    id, name: user.name, email: user.email, batch: normalizeBatch(user.batch) || '', collegeId: user.collegeId || '',
    attempts: total, accuracyPct: pct(correct, total), modules, modulesPractised,
    mockCount: m.length, mockAvgPct: m.length ? Math.round(avg(m.slice(0, 3).map((x) => x.pct))) : null, mockBestPct: m.length ? Math.max(...m.map((x) => x.pct)) : null,
    interviewCount: iv.length, interviewAvg: iv.length ? Math.round(avg(iv.slice(0, 3).map((x) => x.overall)) * 10) / 10 : null,
    lastActive, idleDays, inactive: idleDays === null || idleDays >= INACTIVE_DAYS,
    readiness: r.score, band: r.band, readinessParts: r.parts,
  };
}

// CSV with a header row. Cells that start with = + - @ are prefixed with a
// quote so a spreadsheet never runs them as formulas.
function toCsv(rows) {
  const cols = [
    ['Name', (r) => r.name], ['Email', (r) => r.email], ['Register number', (r) => r.collegeId], ['Batch', (r) => r.batch],
    ['Readiness', (r) => r.readiness], ['Band', (r) => r.band], ['Questions answered', (r) => r.attempts], ['Accuracy %', (r) => r.accuracyPct ?? ''],
    ...MODULES.map((mod) => [`${mod} accuracy %`, (r) => r.modules[mod].accuracyPct ?? '']),
    ['Mock tests', (r) => r.mockCount], ['Mock average %', (r) => r.mockAvgPct ?? ''], ['Mock best %', (r) => r.mockBestPct ?? ''],
    ['Mock interviews', (r) => r.interviewCount], ['Interview average /10', (r) => r.interviewAvg ?? ''],
    ['Last active', (r) => (r.lastActive ? new Date(r.lastActive).toISOString().slice(0, 10) : 'Never')],
  ];
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map((c) => cell(c[0])).join(','), ...rows.map((r) => cols.map((c) => cell(c[1](r))).join(','))].join('\n');
}

// Only http(s) links are stored, so a notice can't carry a javascript: URL.
function safeLink(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) ? u.toString() : null; } catch { return null; }
}

module.exports = { MODULES, INACTIVE_DAYS, BANDS, WEIGHTS, normalizeBatch, readiness, bandFor, studentRow, toCsv, safeLink };
