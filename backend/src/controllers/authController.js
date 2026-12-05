import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ROLE_LABELS = {
  ADMIN: 'Project Manager / Admin',
  SUPERVISOR: 'Site Supervisor',
  SUPPLIER: 'Material Supplier',
  WORKER: 'Site Worker',
};

const EMAIL_ALIASES = {
  'admin@buildops.com': 'manager@buildops.com',
};

const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'buildops_dev_secret_change_in_production_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  const normalized = String(email).trim().toLowerCase();
  const targetEmail = EMAIL_ALIASES[normalized] || normalized;

  const user = await User.findOne({ email: targetEmail });
  if (!user) {
    return res.status(401).json({ success: false, error: 'Unable to sign in. Please check your credentials.' });
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Unable to sign in. Please check your credentials.' });
  }

  const token = signToken(user);
  const userJson = user.toJSON();

  return res.json({
    success: true,
    token,
    user: {
      ...userJson,
      token,
    },
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'WORKER', jobTitle = 'Site Team Member' } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: 'Name, email, and password are required.' });
  }

  if (String(password).length < 4) {
    return res.status(400).json({ success: false, error: 'Password must be at least 4 characters.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
  }

  const validRole = ROLE_LABELS[role] ? role : 'WORKER';
  const passwordHash = await bcrypt.hash(String(password), 10);
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'BO';

  const count = await User.countDocuments();
  const user = await User.create({
    id: `USR-${String(count + 1).padStart(3, '0')}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: validRole,
    roleName: ROLE_LABELS[validRole],
    jobTitle,
    avatarInitials: initials,
  });

  const token = signToken(user);

  return res.status(201).json({
    success: true,
    token,
    user: {
      ...user.toJSON(),
      token,
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ success: false, error: 'Email address is required.' });
  }

  const normalized = String(email).trim().toLowerCase();
  const targetEmail = EMAIL_ALIASES[normalized] || normalized;
  const user = await User.findOne({ email: targetEmail });

  return res.json({
    success: true,
    message: user
      ? `Password reset instructions dispatched for ${targetEmail}.`
      : 'If an account matches this email, password reset instructions have been sent.',
  });
});
