// Account details for the signed-in user, and role management for admins.

const mongoose = require('mongoose');
const User = require('../models/User');
const ProfilePhoto = require('../models/ProfilePhoto');
const PR = require('../utils/profile');

const ROLES = ['student', 'contributor', 'placement_officer', 'admin'];
const TRACKS = ['technical', 'non_technical'];
const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, batch: u.batch || '', collegeId: u.collegeId || '', track: u.track || 'technical',
  headline: u.headline || '', degree: u.degree || '', specialisation: u.specialisation || '', college: u.college || '',
  gradYear: u.gradYear ?? null, cgpa: u.cgpa ?? null, targetRoles: u.targetRoles || [], skills: u.skills || [],
  links: { linkedin: u.links?.linkedin || '', github: u.links?.github || '', portfolio: u.links?.portfolio || '' },
  avatar: { kind: u.avatar?.kind || 'initials', character: u.avatar?.character || null }, photoVersion: u.photoVersion || null,
  completeness: PR.completeness(u),
});

// GET /api/auth/me - the current account, with the role as it is now
// (an admin may have changed it since the user signed in).
async function me(req, res) {
  try {
    const u = await User.findById(req.user.id);
    if (!u) return res.status(404).json({ message: 'Account not found.' });
    res.json(publicUser(u));
  } catch (err) {
    res.status(500).json({ message: 'Could not load your account', error: err.message });
  }
}

// PATCH /api/auth/me { name, batch, collegeId, track } - students fix their own details.
async function updateMe(req, res) {
  try {
    const u = await User.findById(req.user.id);
    if (!u) return res.status(404).json({ message: 'Account not found.' });
    const { name, batch, collegeId, track } = req.body || {};
    if (name !== undefined) {
      const n = String(name).trim();
      if (!n) return res.status(400).json({ message: 'Your name can\'t be empty.' });
      u.name = n.slice(0, 80);
    }
    if (batch !== undefined) u.batch = String(batch).trim().slice(0, 40);
    if (collegeId !== undefined) u.collegeId = String(collegeId).trim().slice(0, 40);
    if (track !== undefined) {
      if (!TRACKS.includes(track)) return res.status(400).json({ message: 'Choose technical or non-technical.' });
      u.track = track;
    }
    // Target roles are checked against the track being saved.
    const { value, error } = PR.cleanProfile(req.body, u.track);
    if (error) return res.status(400).json({ message: error });
    if (value.avatar?.kind === 'photo' && !u.photoVersion) return res.status(400).json({ message: 'Upload a photo first.' });
    Object.assign(u, value);
    // Switching track drops roles that belong to the other track.
    if (track !== undefined && value.targetRoles === undefined) u.targetRoles = (u.targetRoles || []).filter((r) => PR.TARGET_ROLES[u.track].includes(r));
    await u.save();
    res.json(publicUser(u));
  } catch (err) {
    res.status(500).json({ message: 'Could not save your details', error: err.message });
  }
}

// GET /api/admin/users?q=&role=
async function listUsers(req, res) {
  try {
    const filter = {};
    if (ROLES.includes(req.query.role)) filter.role = req.query.role;
    const q = String(req.query.q || '').trim();
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { collegeId: rx }];
    }
    const users = await User.find(filter).sort({ role: 1, name: 1 }).limit(200);
    res.json(users.map(publicUser));
  } catch (err) {
    res.status(500).json({ message: 'Could not load users', error: err.message });
  }
}

// PATCH /api/admin/users/:id/role { role }
async function setRole(req, res) {
  try {
    const { role } = req.body || {};
    if (!ROLES.includes(role)) return res.status(400).json({ message: 'Choose a valid role.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'User not found.' });
    if (String(req.params.id) === String(req.user.id)) return res.status(400).json({ message: 'You can\'t change your own role. Ask another admin.' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ message: 'User not found.' });
    u.role = role;
    await u.save();
    res.json(publicUser(u));
  } catch (err) {
    res.status(500).json({ message: 'Could not change the role', error: err.message });
  }
}

// GET /api/auth/profile-options - the lists the profile form offers.
function profileOptions(req, res) {
  res.json({ targetRoles: PR.TARGET_ROLES, degrees: PR.DEGREES, characterParts: PR.CHARACTER_PARTS });
}

// PUT /api/auth/me/photo { dataUrl }
async function uploadPhoto(req, res) {
  try {
    const { value, error } = PR.decodePhoto(req.body?.dataUrl);
    if (error) return res.status(400).json({ message: error });
    await ProfilePhoto.findOneAndUpdate({ userId: req.user.id }, { ...value, userId: req.user.id }, { upsert: true });
    const u = await User.findById(req.user.id);
    if (!u) return res.status(404).json({ message: 'Account not found.' });
    u.photoVersion = Date.now();
    u.avatar = { kind: 'photo', character: u.avatar?.character || null };
    await u.save();
    res.json(publicUser(u));
  } catch (err) {
    res.status(500).json({ message: 'Could not save your photo', error: err.message });
  }
}

// DELETE /api/auth/me/photo
async function deletePhoto(req, res) {
  try {
    await ProfilePhoto.deleteOne({ userId: req.user.id });
    const u = await User.findById(req.user.id);
    if (!u) return res.status(404).json({ message: 'Account not found.' });
    u.photoVersion = undefined;
    if (u.avatar?.kind === 'photo') u.avatar = { kind: 'initials', character: u.avatar?.character || null };
    await u.save();
    res.json(publicUser(u));
  } catch (err) {
    res.status(500).json({ message: 'Could not remove your photo', error: err.message });
  }
}

// GET /api/users/:id/photo - the student themself, or the placement cell and admins.
async function getPhoto(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
    const own = String(req.params.id) === String(req.user.id);
    if (!own) {
      const viewer = await User.findById(req.user.id).select('role');
      if (!viewer || !['placement_officer', 'admin'].includes(viewer.role)) return res.status(403).end();
    }
    const p = await ProfilePhoto.findOne({ userId: req.params.id });
    if (!p) return res.status(404).end();
    res.set('Content-Type', p.contentType);
    res.set('Cache-Control', 'private, max-age=86400');
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(p.data);
  } catch (err) {
    res.status(500).end();
  }
}

module.exports = { me, updateMe, listUsers, setRole, ROLES, profileOptions, uploadPhoto, deletePhoto, getPhoto, publicUser };
