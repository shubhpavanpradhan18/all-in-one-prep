// The placement cell dashboard: class analytics, one student's progress,
// CSV export, and the drives and announcements students see at home.
// Every route here is limited to placement officers and admins.

const mongoose = require('mongoose');
const User = require('../models/User');
const Attempt = require('../models/Attempt');
const MockAttempt = require('../models/MockAttempt');
const InterviewSession = require('../models/InterviewSession');
const CommPractice = require('../models/CommPractice');
const Drive = require('../models/Drive');
const Announcement = require('../models/Announcement');
const P = require('../utils/placement');
const { getTopicStats, getWeakTopics } = require('../utils/progress');
const { getActivity } = require('../utils/activity');

const STUDENT_ROLES = ['student', 'contributor'];
const oid = (id) => new mongoose.Types.ObjectId(id);

// Students, optionally only one batch ("none" = students with no batch set).
async function studentsIn(batch) {
  const users = await User.find({ role: { $in: STUDENT_ROLES } }).select('name email batch collegeId track createdAt degree specialisation college gradYear cgpa targetRoles skills headline links avatar photoVersion').lean();
  if (!batch) return users;
  if (batch === 'none') return users.filter((u) => !P.normalizeBatch(u.batch));
  return users.filter((u) => P.normalizeBatch(u.batch) === P.normalizeBatch(batch));
}

// Per-student stats for many students in three queries.
async function statsFor(ids) {
  const objIds = ids.map(oid);
  const [att, mocks, ivs, comms] = await Promise.all([
    Attempt.aggregate([
      { $match: { userId: { $in: objIds } } },
      { $group: { _id: { u: '$userId', m: '$module' }, total: { $sum: 1 }, correct: { $sum: { $cond: ['$isCorrect', 1, 0] } }, last: { $max: '$attemptedAt' } } },
    ]),
    MockAttempt.find({ userId: { $in: objIds }, status: 'finished' }).sort({ finishedAt: -1 }).select('userId slug testName company marks maxMarks finishedAt length').lean(),
    InterviewSession.find({ userId: { $in: objIds }, status: 'finished', 'report.overall': { $exists: true } }).sort({ finishedAt: -1 }).select('userId type company report.overall report.verdict finishedAt').lean(),
    CommPractice.find({ userId: { $in: objIds }, status: 'finished', overall: { $ne: null } }).sort({ createdAt: -1 }).select('userId kind topic overall createdAt').lean(),
  ]);
  const attempts = new Map();
  for (const r of att) {
    const id = String(r._id.u);
    const a = attempts.get(id) || { byModule: {}, last: null };
    a.byModule[r._id.m] = { total: r.total, correct: r.correct };
    if (!a.last || r.last > a.last) a.last = r.last;
    attempts.set(id, a);
  }
  const group = (list, map) => { const out = new Map(); for (const x of list) { const id = String(x.userId); if (!out.has(id)) out.set(id, []); out.get(id).push(map(x)); } return out; };
  return {
    attempts,
    mocks: group(mocks, (m) => ({ pct: m.maxMarks ? Math.round((m.marks / m.maxMarks) * 100) : 0, finishedAt: m.finishedAt, testName: m.testName, slug: m.slug, length: m.length })),
    interviews: group(ivs, (s) => ({ overall: s.report.overall, verdict: s.report.verdict, finishedAt: s.finishedAt, type: s.type, company: s.company })),
    comms: group(comms, (c) => ({ kind: c.kind, topic: c.topic, overall: c.overall, finishedAt: c.createdAt })),
    rawMocks: mocks, rawInterviews: ivs, rawComms: comms,
  };
}

const fail = (res, what) => (err) => res.status(500).json({ message: `Could not load ${what}`, error: err.message });

// GET /api/placement/batches
async function listBatches(req, res) {
  try {
    const users = await User.find({ role: { $in: STUDENT_ROLES } }).select('batch').lean();
    const counts = {};
    let none = 0;
    for (const u of users) { const b = P.normalizeBatch(u.batch); if (b) counts[b] = (counts[b] || 0) + 1; else none++; }
    res.json({ batches: Object.entries(counts).sort().map(([name, students]) => ({ name, students })), withoutBatch: none });
  } catch (err) { fail(res, 'batches')(err); }
}

// GET /api/placement/overview?batch=
async function overview(req, res) {
  try {
    const users = await studentsIn(req.query.batch);
    const ids = users.map((u) => String(u._id));
    const stats = await statsFor(ids);
    const now = new Date();
    const rows = users.map((u) => P.studentRow(u, stats, now));
    const objIds = ids.map(oid);

    // Class accuracy per module.
    const modules = P.MODULES.map((m) => {
      let total = 0, correct = 0, students = 0;
      for (const a of stats.attempts.values()) { const s = a.byModule[m]; if (s) { total += s.total; correct += s.correct; students++; } }
      return { module: m, total, students, accuracyPct: total ? Math.round((correct / total) * 1000) / 10 : null };
    });

    // Topics the class finds hardest: enough answers to mean something, lowest accuracy first.
    const topics = ids.length ? await Attempt.aggregate([
      { $match: { userId: { $in: objIds }, topic: { $ne: null } } },
      { $group: { _id: { m: '$module', t: '$topic', u: '$userId' }, total: { $sum: 1 }, correct: { $sum: { $cond: ['$isCorrect', 1, 0] } } } },
      { $group: { _id: { m: '$_id.m', t: '$_id.t' }, total: { $sum: '$total' }, correct: { $sum: '$correct' }, students: { $sum: 1 },
        struggling: { $sum: { $cond: [{ $and: [{ $gte: ['$total', 3] }, { $lt: [{ $divide: ['$correct', '$total'] }, 0.6] }] }, 1, 0] } } } },
      { $match: { total: { $gte: 15 } } },
      { $project: { _id: 0, module: '$_id.m', topic: '$_id.t', total: 1, students: 1, struggling: 1, accuracyPct: { $round: [{ $multiply: [{ $divide: ['$correct', '$total'] }, 100] }, 1] } } },
      { $sort: { accuracyPct: 1 } },
      { $limit: 8 },
    ]) : [];

    // Weekly activity for the last 8 weeks: active students and answers.
    const since = new Date(now.getTime() - 56 * 86400000);
    const weekly = ids.length ? await Attempt.aggregate([
      { $match: { userId: { $in: objIds }, attemptedAt: { $gte: since } } },
      { $group: { _id: { w: { $floor: { $divide: [{ $subtract: ['$attemptedAt', since] }, 7 * 86400000] } }, u: '$userId' }, n: { $sum: 1 } } },
      { $group: { _id: '$_id.w', students: { $sum: 1 }, answers: { $sum: '$n' } } },
    ]) : [];
    const weeks = Array.from({ length: 8 }, (_, w) => {
      const r = weekly.find((x) => x._id === w);
      return { weekStart: new Date(since.getTime() + w * 7 * 86400000).toISOString().slice(0, 10), activeStudents: r ? r.students : 0, answers: r ? r.answers : 0 };
    });

    // Mock tests by test, and interviews by type.
    const mockTests = {};
    for (const m of stats.rawMocks) {
      const k = m.testName; const pctv = m.maxMarks ? (m.marks / m.maxMarks) * 100 : 0;
      mockTests[k] = mockTests[k] || { testName: k, sittings: 0, students: new Set(), sum: 0, best: 0 };
      const t = mockTests[k]; t.sittings++; t.students.add(String(m.userId)); t.sum += pctv; t.best = Math.max(t.best, pctv);
    }
    const interviewTypes = {};
    for (const s of stats.rawInterviews) {
      const k = s.type;
      interviewTypes[k] = interviewTypes[k] || { type: k, sessions: 0, students: new Set(), sum: 0, ready: 0 };
      const t = interviewTypes[k]; t.sessions++; t.students.add(String(s.userId)); t.sum += s.report.overall; if (s.report.overall >= 8) t.ready++;
    }

    const commKinds = {};
    for (const c of stats.rawComms) {
      commKinds[c.kind] = commKinds[c.kind] || { kind: c.kind, sessions: 0, students: new Set(), sum: 0 };
      const t = commKinds[c.kind]; t.sessions++; t.students.add(String(c.userId)); t.sum += c.overall;
    }

    const bands = Object.fromEntries(P.BANDS.map((b) => [b, rows.filter((r) => r.band === b).length]));
    res.json({
      students: rows.length,
      activeThisWeek: rows.filter((r) => r.idleDays !== null && r.idleDays < 7).length,
      neverStarted: rows.filter((r) => !r.lastActive).length,
      averageReadiness: rows.length ? Math.round(rows.reduce((a, r) => a + r.readiness, 0) / rows.length) : 0,
      bands, modules, topics, weeks,
      mockTests: Object.values(mockTests).map((t) => ({ testName: t.testName, sittings: t.sittings, students: t.students.size, avgPct: Math.round(t.sum / t.sittings), bestPct: Math.round(t.best) })).sort((a, b) => b.sittings - a.sittings),
      interviews: Object.values(interviewTypes).map((t) => ({ type: t.type, sessions: t.sessions, students: t.students.size, avgScore: Math.round((t.sum / t.sessions) * 10) / 10, readyShare: Math.round((t.ready / t.sessions) * 100) })),
      communication: Object.values(commKinds).map((t) => ({ kind: t.kind, sessions: t.sessions, students: t.students.size, avgScore: Math.round((t.sum / t.sessions) * 10) / 10 })),
      tracks: { technical: rows.filter((r) => r.track === 'technical').length, nonTechnical: rows.filter((r) => r.track === 'non_technical').length },
      needAttention: rows.filter((r) => r.inactive || r.band === 'Not started').sort((a, b) => (b.idleDays ?? 9999) - (a.idleDays ?? 9999)).slice(0, 10)
        .map((r) => ({ id: r.id, name: r.name, batch: r.batch, idleDays: r.idleDays, readiness: r.readiness, band: r.band })),
      weights: P.WEIGHTS,
    });
  } catch (err) { fail(res, 'the class overview')(err); }
}

const SORTS = {
  readiness: (a, b) => b.readiness - a.readiness,
  name: (a, b) => a.name.localeCompare(b.name),
  accuracy: (a, b) => (b.accuracyPct ?? -1) - (a.accuracyPct ?? -1),
  activity: (a, b) => (a.idleDays ?? 9999) - (b.idleDays ?? 9999),
  mocks: (a, b) => (b.mockAvgPct ?? -1) - (a.mockAvgPct ?? -1),
};

async function rowsFor(query) {
  const users = await studentsIn(query.batch);
  const stats = await statsFor(users.map((u) => String(u._id)));
  let rows = users.map((u) => P.studentRow(u, stats));
  const q = String(query.q || '').trim().toLowerCase();
  if (q) rows = rows.filter((r) => r.name.toLowerCase().includes(q) || r.email.includes(q) || r.collegeId.toLowerCase().includes(q));
  if (query.band && P.BANDS.includes(query.band)) rows = rows.filter((r) => r.band === query.band);
  if (query.inactive === '1') rows = rows.filter((r) => r.inactive);
  if (query.track === 'technical' || query.track === 'non_technical') rows = rows.filter((r) => r.track === query.track);
  // Drive eligibility: target role, year of passing and a minimum CGPA.
  if (query.role) rows = rows.filter((r) => r.targetRoles.includes(String(query.role)));
  if (query.year) rows = rows.filter((r) => r.gradYear === Number(query.year));
  if (query.minCgpa !== undefined && query.minCgpa !== '') { const m = Number(query.minCgpa); if (Number.isFinite(m)) rows = rows.filter((r) => r.cgpa !== null && r.cgpa >= m); }
  return rows.sort(SORTS[query.sort] || SORTS.readiness);
}

// GET /api/placement/students?batch=&q=&band=&inactive=1&sort=
async function listStudents(req, res) {
  try { res.json(await rowsFor(req.query)); } catch (err) { fail(res, 'students')(err); }
}

// GET /api/placement/students.csv  (same filters)
async function exportCsv(req, res) {
  try {
    const rows = await rowsFor(req.query);
    const name = `students-${P.normalizeBatch(req.query.batch) || 'all'}-${new Date().toISOString().slice(0, 10)}.csv`.replace(/[^A-Za-z0-9._-]+/g, '-');
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${name}"`);
    res.send(`﻿${P.toCsv(rows)}`); // BOM so Excel reads ₹ and accents correctly
  } catch (err) { fail(res, 'the export')(err); }
}

// GET /api/placement/students/:id
// Scores and progress only: interview transcripts and resume text stay private to the student.
async function studentDetail(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Student not found.' });
    const user = await User.findOne({ _id: req.params.id, role: { $in: STUDENT_ROLES } }).select('name email batch collegeId track createdAt degree specialisation college gradYear cgpa targetRoles skills headline links avatar photoVersion').lean();
    if (!user) return res.status(404).json({ message: 'Student not found.' });
    const id = String(user._id);
    const stats = await statsFor([id]);
    const [topics, weak, activity] = await Promise.all([getTopicStats(id), getWeakTopics(id, { limit: 8 }), getActivity(id)]);
    res.json({
      ...P.studentRow(user, stats), joined: user.createdAt,
      headline: user.headline || '', specialisation: user.specialisation || '', college: user.college || '', skills: user.skills || [],
      links: user.links || {}, avatar: user.avatar || { kind: 'initials' }, photoVersion: user.photoVersion || null,
      topics, weakTopics: weak, activity: { streak: activity.streak, days: activity.days },
      mocks: (stats.mocks.get(id) || []).slice(0, 15),
      interviews: (stats.interviews.get(id) || []).slice(0, 15),
      communication: (stats.comms.get(id) || []).slice(0, 15),
    });
  } catch (err) { fail(res, 'this student')(err); }
}

// An update that clears optional dates the officer emptied, instead of
// leaving the old date in place.
function withUnset(value, optional) {
  const $set = { ...value }, $unset = {};
  for (const k of optional) if ($set[k] === undefined) { delete $set[k]; $unset[k] = 1; }
  return Object.keys($unset).length ? { $set, $unset } : { $set };
}

// ---------------------------------------------------------------- drives
function driveInput(body) {
  const b = body || {};
  const company = String(b.company || '').trim(), role = String(b.role || '').trim();
  const driveDate = b.driveDate ? new Date(b.driveDate) : new Date(NaN);
  if (!company || !role || Number.isNaN(driveDate.getTime())) return { error: 'Company, role and drive date are required.' };
  const applyBy = b.applyBy ? new Date(b.applyBy) : null;
  if (applyBy && Number.isNaN(applyBy.getTime())) return { error: 'The apply-by date is not a valid date.' };
  const link = P.safeLink(b.link);
  if (link === null) return { error: 'The link must start with http:// or https://.' };
  if (link.length > 500) return { error: 'The link is too long (500 characters at most).' };
  const batches = (Array.isArray(b.batches) ? b.batches : String(b.batches || '').split(',')).map(P.normalizeBatch).filter(Boolean);
  return { value: {
    company: company.slice(0, 80), role: role.slice(0, 120), package: String(b.package || '').trim().slice(0, 60),
    eligibility: String(b.eligibility || '').trim().slice(0, 400), batches: [...new Set(batches)], driveDate, applyBy: applyBy || undefined,
    link, details: String(b.details || '').trim().slice(0, 1500),
  } };
}

async function listDrives(req, res) {
  try { res.json(await Drive.find().sort({ driveDate: -1 }).limit(200).lean()); } catch (err) { fail(res, 'drives')(err); }
}
async function createDrive(req, res) {
  try {
    const { value, error } = driveInput(req.body);
    if (error) return res.status(400).json({ message: error });
    res.status(201).json(await Drive.create({ ...value, createdBy: req.user.id }));
  } catch (err) { fail(res, 'the drive')(err); }
}
async function updateDrive(req, res) {
  try {
    const { value, error } = driveInput(req.body);
    if (error) return res.status(400).json({ message: error });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Drive not found.' });
    const d = await Drive.findByIdAndUpdate(req.params.id, withUnset(value, ['applyBy']), { new: true });
    if (!d) return res.status(404).json({ message: 'Drive not found.' });
    res.json(d);
  } catch (err) { fail(res, 'the drive')(err); }
}
async function deleteDrive(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Drive not found.' });
    await Drive.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) { fail(res, 'the drive')(err); }
}

// ---------------------------------------------------------------- announcements
function announcementInput(body) {
  const b = body || {};
  const title = String(b.title || '').trim(), text = String(b.body || '').trim();
  if (!title || !text) return { error: 'A title and a message are required.' };
  const expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { error: 'The end date is not a valid date.' };
  return { value: { title: title.slice(0, 120), body: text.slice(0, 1500), batch: P.normalizeBatch(b.batch), pinned: !!b.pinned, expiresAt: expiresAt || undefined } };
}
async function listAnnouncements(req, res) {
  try { res.json(await Announcement.find().sort({ createdAt: -1 }).limit(200).lean()); } catch (err) { fail(res, 'announcements')(err); }
}
async function createAnnouncement(req, res) {
  try {
    const { value, error } = announcementInput(req.body);
    if (error) return res.status(400).json({ message: error });
    res.status(201).json(await Announcement.create({ ...value, createdBy: req.user.id }));
  } catch (err) { fail(res, 'the announcement')(err); }
}
async function updateAnnouncement(req, res) {
  try {
    const { value, error } = announcementInput(req.body);
    if (error) return res.status(400).json({ message: error });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Announcement not found.' });
    const a = await Announcement.findByIdAndUpdate(req.params.id, withUnset(value, ['expiresAt']), { new: true });
    if (!a) return res.status(404).json({ message: 'Announcement not found.' });
    res.json(a);
  } catch (err) { fail(res, 'the announcement')(err); }
}
async function deleteAnnouncement(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Announcement not found.' });
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) { fail(res, 'the announcement')(err); }
}

// GET /api/notices  (any signed-in user) - what the student's home page shows:
// current announcements and upcoming drives for their batch or for everyone.
async function notices(req, res) {
  try {
    const user = await User.findById(req.user.id).select('batch').lean();
    const batch = P.normalizeBatch(user?.batch);
    const now = new Date();
    const startOfToday = new Date(now.getTime() - 86400000);
    const [announcements, drives] = await Promise.all([
      Announcement.find({ batch: { $in: ['', batch].filter((x, i, a) => a.indexOf(x) === i) }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] })
        .sort({ pinned: -1, createdAt: -1 }).limit(10).select('title body batch pinned createdAt').lean(),
      Drive.find({ driveDate: { $gte: startOfToday }, $or: [{ batches: { $size: 0 } }, ...(batch ? [{ batches: batch }] : [])] })
        .sort({ driveDate: 1 }).limit(10).select('-createdBy').lean(),
    ]);
    res.json({ announcements, drives });
  } catch (err) { fail(res, 'notices')(err); }
}

module.exports = {
  listBatches, overview, listStudents, exportCsv, studentDetail,
  listDrives, createDrive, updateDrive, deleteDrive,
  listAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement,
  notices, driveInput, announcementInput,
};
