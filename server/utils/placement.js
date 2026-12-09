// Placement cell logic with no database or HTTP: batch names, the readiness
// score, student rows and CSV export. Kept pure so it can be unit tested.

const MODULES = ['aptitude', 'dsa', 'cs_fundamentals', 'code_reading', 'system_design', 'business'];
// Modules that count towards coverage for each track.
const TRACK_MODULES = {
  technical: ['aptitude', 'dsa', 'cs_fundamentals', 'code_reading', 'system_design'],
  non_technical: ['aptitude', 'business'],
};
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
//   module coverage    15  (modules of their track with 10+ answers)
//   mock tests         30  (average of the latest three, in %)
//   interviews         20  (latest three mock interview scores, out of 10; on the
//                          non-technical track, communication practice counts too)
// A part the student hasn't done yet scores 0: not having taken a mock test
// really does mean being less ready. Returns the parts too, so the
// dashboard can show why a score is low.
const WEIGHTS = { practice: 35, coverage: 15, mocks: 30, interviews: 20 };
function readiness({ attempts = 0, correct = 0, modulesPractised = 0, moduleCount = TRACK_MODULES.technical.length, mockPcts = [], interviewScores = [] }) {
  const practice = attempts ? (correct / attempts) * Math.min(1, attempts / ACCURACY_FULL_AT) : 0;
  const coverage = Math.min(1, modulesPractised / moduleCount);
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
//   comms: Map userId -> [{ kind, overall, finishedAt }] newest first (optional)
function studentRow(user, { attempts, mocks, interviews, comms = new Map() }, now = new Date()) {
  const id = String(user._id);
  const track = user.track === 'non_technical' ? 'non_technical' : 'technical';
  const a = attempts.get(id) || { byModule: {}, last: null };
  const m = mocks.get(id) || [];
  const iv = interviews.get(id) || [];
  const cm = comms.get(id) || [];
  let total = 0, correct = 0, modulesPractised = 0;
  const modules = {};
  for (const mod of MODULES) {
    const s = a.byModule[mod] || { total: 0, correct: 0 };
    total += s.total; correct += s.correct;
    if (s.total >= COVERAGE_MIN && TRACK_MODULES[track].includes(mod)) modulesPractised++;
    modules[mod] = { total: s.total, accuracyPct: pct(s.correct, s.total) };
  }
  const lastTimes = [a.last, m[0]?.finishedAt, iv[0]?.finishedAt, cm[0]?.finishedAt].filter(Boolean).map((d) => new Date(d).getTime());
  // Spoken and written practice is part of the interview picture for non-technical roles.
  const spoken = track === 'non_technical'
    ? [...iv.map((x) => ({ s: x.overall, t: x.finishedAt })), ...cm.map((x) => ({ s: x.overall, t: x.finishedAt }))].sort((x, y) => new Date(y.t) - new Date(x.t)).map((x) => x.s)
    : iv.map((x) => x.overall);
  const lastActive = lastTimes.length ? new Date(Math.max(...lastTimes)) : null;
  const idleDays = lastActive ? Math.floor((now - lastActive) / 86400000) : null;
  const r = readiness({ attempts: total, correct, modulesPractised, moduleCount: TRACK_MODULES[track].length, mockPcts: m.map((x) => x.pct), interviewScores: spoken });
  return {
    id, name: user.name, email: user.email, batch: normalizeBatch(user.batch) || '', collegeId: user.collegeId || '', track,
    degree: user.degree || '', gradYear: user.gradYear ?? null, cgpa: user.cgpa ?? null, targetRoles: user.targetRoles || [],
    attempts: total, accuracyPct: pct(correct, total), modules, modulesPractised,
    mockCount: m.length, mockAvgPct: m.length ? Math.round(avg(m.slice(0, 3).map((x) => x.pct))) : null, mockBestPct: m.length ? Math.max(...m.map((x) => x.pct)) : null,
    interviewCount: iv.length, interviewAvg: iv.length ? Math.round(avg(iv.slice(0, 3).map((x) => x.overall)) * 10) / 10 : null,
    commCount: cm.length, commAvg: cm.length ? Math.round(avg(cm.slice(0, 3).map((x) => x.overall)) * 10) / 10 : null,
    lastActive, idleDays, inactive: idleDays === null || idleDays >= INACTIVE_DAYS,
    readiness: r.score, band: r.band, readinessParts: r.parts,
  };
}

// CSV with a header row. Cells that start with = + - @ (or a tab or
// carriage return) are prefixed with a
// quote so a spreadsheet never runs them as formulas.
function toCsv(rows) {
  const cols = [
    ['Name', (r) => r.name], ['Email', (r) => r.email], ['Register number', (r) => r.collegeId], ['Batch', (r) => r.batch],
    ['Degree', (r) => r.degree], ['Year of passing', (r) => r.gradYear ?? ''], ['CGPA', (r) => r.cgpa ?? ''], ['Target roles', (r) => (r.targetRoles || []).join('; ')],
    ['Readiness', (r) => r.readiness], ['Band', (r) => r.band], ['Questions answered', (r) => r.attempts], ['Accuracy %', (r) => r.accuracyPct ?? ''],
    ...MODULES.map((mod) => [`${mod} accuracy %`, (r) => r.modules[mod].accuracyPct ?? '']),
    ['Mock tests', (r) => r.mockCount], ['Mock average %', (r) => r.mockAvgPct ?? ''], ['Mock best %', (r) => r.mockBestPct ?? ''],
    ['Mock interviews', (r) => r.interviewCount], ['Interview average /10', (r) => r.interviewAvg ?? ''],
    ['Communication practices', (r) => r.commCount ?? 0], ['Communication average /10', (r) => r.commAvg ?? ''], ['Track', (r) => (r.track === 'non_technical' ? 'Non-technical' : 'Technical')],
    ['Last active', (r) => (r.lastActive ? new Date(r.lastActive).toISOString().slice(0, 10) : 'Never')],
  ];
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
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

module.exports = { MODULES, TRACK_MODULES, INACTIVE_DAYS, BANDS, WEIGHTS, normalizeBatch, readiness, bandFor, studentRow, toCsv, safeLink };
