// Account details for the signed-in user, and role management for admins.

const mongoose = require('mongoose');
const User = require('../models/User');

const ROLES = ['student', 'contributor', 'placement_officer', 'admin'];
const TRACKS = ['technical', 'non_technical'];
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, batch: u.batch || '', collegeId: u.collegeId || '', track: u.track || 'technical' });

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

module.exports = { me, updateMe, listUsers, setRole, ROLES };
