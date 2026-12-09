const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function register(req, res) {
  try {
    const { name, email, password, batch, collegeId, track } = req.body || {};
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || !password) {
      return res.status(400).json({ message: 'name, email and password are required' });
    }
    if (!EMAIL_RX.test(email.trim()) || email.length > 254) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    if (password.length > 128) {
      return res.status(400).json({ message: 'Use at most 128 characters for your password.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Use at least 8 characters for your password.' });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // role is NOT taken from req.body on purpose — a student should never be
    // able to self-promote to contributor/admin by sending role: 'admin' in
    // the signup request. New accounts always start as 'student'; an admin
    // promotes someone via the admin routes later.
    const short = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
    const user = await User.create({
      name: short(name, 80), email: email.trim().toLowerCase(), passwordHash,
      batch: short(batch, 40), collegeId: short(collegeId, 40),
      track: track === 'non_technical' ? 'non_technical' : 'technical',
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: require('./userController').publicUser(user),
    });
  } catch (err) {
    // Two sign-ups with the same email at the same moment: the unique index stops the second.
    if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: require('./userController').publicUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
}

module.exports = { register, login };
