// Student profile: allowed values and validation, kept apart from HTTP so
// it can be unit tested. Everything a student types is trimmed, length-
// limited and checked here before it reaches the database.

const TARGET_ROLES = {
  technical: [
    'Software Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'Mobile App Developer',
    'Data Analyst', 'Data Scientist', 'Machine Learning Engineer', 'QA / Test Engineer', 'DevOps / Cloud Engineer',
    'Cybersecurity Analyst', 'Database Administrator', 'Systems / Network Engineer', 'IT Support Engineer', 'Technical Consultant',
  ],
  non_technical: [
    'Business Analyst', 'Operations Associate', 'Process Associate (BPO/KPO)', 'Sales / Business Development', 'Marketing Associate',
    'Digital Marketing', 'HR Associate', 'Customer Support', 'Finance / Accounts Associate', 'Management Trainee',
    'Content Writer', 'Product Operations', 'Consulting Analyst', 'Project Coordinator',
  ],
};
const ALL_ROLES = [...new Set([...TARGET_ROLES.technical, ...TARGET_ROLES.non_technical])];
const DEGREES = ['BCA', 'BSc', 'BTech / BE', 'BCom', 'BBA', 'BA', 'MCA', 'MSc', 'MTech / ME', 'MBA', 'MCom', 'MA', 'Other'];

// The animated character: each part is picked from a fixed list.
const CHARACTER_PARTS = {
  skin: 6, hair: 7, hairColor: 6, eyes: 3, accessory: 4, shirt: 6, bg: 6,
};

const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
function link(v, hosts) {
  const s = String(v || '').trim();
  if (!s) return '';
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  if (!['http:', 'https:'].includes(u.protocol)) return null;
  if (hosts && !hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) return null;
  return u.toString().slice(0, 300);
}

// Returns { value } with only the fields that were sent, or { error }.
function cleanProfile(body, track) {
  const b = body || {};
  const v = {};
  if (b.headline !== undefined) v.headline = str(b.headline, 120);
  if (b.degree !== undefined) {
    const d = str(b.degree, 30);
    if (d && !DEGREES.includes(d)) return { error: 'Choose a degree from the list.' };
    v.degree = d;
  }
  if (b.specialisation !== undefined) v.specialisation = str(b.specialisation, 80);
  if (b.college !== undefined) v.college = str(b.college, 120);
  if (b.gradYear !== undefined) {
    if (b.gradYear === '' || b.gradYear === null) v.gradYear = null;
    else {
      const y = Number(b.gradYear);
      if (!Number.isInteger(y) || y < 2000 || y > 2040) return { error: 'Year of passing should be a year such as 2027.' };
      v.gradYear = y;
    }
  }
  if (b.cgpa !== undefined) {
    if (b.cgpa === '' || b.cgpa === null) v.cgpa = null;
    else {
      const c = Number(b.cgpa);
      if (!Number.isFinite(c) || c < 0 || c > 10) return { error: 'CGPA should be between 0 and 10.' };
      v.cgpa = Math.round(c * 100) / 100;
    }
  }
  if (b.targetRoles !== undefined) {
    if (!Array.isArray(b.targetRoles)) return { error: 'Target roles should be a list.' };
    const allowed = TARGET_ROLES[track] || ALL_ROLES;
    const roles = [...new Set(b.targetRoles.map((r) => str(r, 60)))].filter((r) => allowed.includes(r));
    if (roles.length > 5) return { error: 'Pick up to five target roles.' };
    v.targetRoles = roles;
  }
  if (b.skills !== undefined) {
    if (!Array.isArray(b.skills)) return { error: 'Skills should be a list.' };
    const seen = new Set();
    v.skills = b.skills.map((s) => str(s, 30)).filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 15);
  }
  if (b.links !== undefined) {
    const l = b.links || {};
    const linkedin = link(l.linkedin, ['linkedin.com']);
    const github = link(l.github, ['github.com']);
    const portfolio = link(l.portfolio);
    if (linkedin === null) return { error: 'The LinkedIn link should be a linkedin.com address.' };
    if (github === null) return { error: 'The GitHub link should be a github.com address.' };
    if (portfolio === null) return { error: 'The portfolio link should start with http:// or https://.' };
    v.links = { linkedin, github, portfolio };
  }
  if (b.avatar !== undefined) {
    const a = b.avatar || {};
    if (!['initials', 'photo', 'character'].includes(a.kind)) return { error: 'Choose initials, a photo or a character.' };
    const character = {};
    for (const [part, count] of Object.entries(CHARACTER_PARTS)) {
      const n = Number(a.character?.[part] ?? 0);
      character[part] = Number.isInteger(n) && n >= 0 && n < count ? n : 0;
    }
    v.avatar = { kind: a.kind, character };
  }
  return { value: v };
}

// How complete the profile is, and what's missing, for the strength meter.
const CHECKS = [
  ['picture', 'a photo or character', (u) => u.avatar?.kind === 'character' || (u.avatar?.kind === 'photo' && u.photoVersion)],
  ['headline', 'a one-line headline', (u) => !!u.headline],
  ['academics', 'your degree, college and year of passing', (u) => !!(u.degree && u.college && u.gradYear)],
  ['batch', 'your batch', (u) => !!u.batch],
  ['roles', 'at least one target role', (u) => (u.targetRoles || []).length > 0],
  ['skills', 'at least three skills', (u) => (u.skills || []).length >= 3],
  ['links', 'a LinkedIn or GitHub link', (u) => !!(u.links?.linkedin || u.links?.github)],
];
function completeness(u) {
  const missing = CHECKS.filter(([, , ok]) => !ok(u)).map(([key, label]) => ({ key, label }));
  return { pct: Math.round(((CHECKS.length - missing.length) / CHECKS.length) * 100), missing };
}

// Profile photos arrive as data URLs, already resized in the browser.
// Only real JPEG, PNG or WebP files up to 300 KB are accepted.
const MAX_PHOTO = 300 * 1024;
function decodePhoto(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'Upload a JPEG, PNG or WebP image.' };
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX_PHOTO) return { error: 'That image is too large. Try a smaller one.' };
  const magic = {
    'image/jpeg': buf[0] === 0xff && buf[1] === 0xd8,
    'image/png': buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/webp': buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP',
  };
  if (!magic[m[1]]) return { error: 'That file is not a valid image.' };
  return { value: { data: buf, contentType: m[1] } };
}

module.exports = { TARGET_ROLES, ALL_ROLES, DEGREES, CHARACTER_PARTS, cleanProfile, completeness, decodePhoto, MAX_PHOTO };
