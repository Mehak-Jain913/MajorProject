import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Project } from '../models/ProjectModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const computeInitials = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'PM';

const validatePasswordStrength = (password) => {
  const str = String(password || '');
  if (str.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(str) || !/[0-9]/.test(str)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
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

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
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
  const { name, email, password, confirmPassword, companyName = '' } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, error: 'Full name is required.' });
  }

  if (!email || !String(email).trim()) {
    return res.status(400).json({ success: false, error: 'Email address is required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }

  if (!password) {
    return res.status(400).json({ success: false, error: 'Password is required.' });
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return res.status(400).json({ success: false, error: passwordError });
  }

  if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
    return res.status(400).json({ success: false, error: 'Passwords do not match.' });
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({
      success: false,
      error: 'An account with this email address already exists.',
    });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const trimmedName = String(name).trim();
  const initials = computeInitials(trimmedName);

  try {
    // Public registration strictly assigns the Project Manager role regardless of request body
    const user = await User.create({
      id: generateUniqueId('USR'),
      name: trimmedName,
      email: normalizedEmail,
      companyName: String(companyName || '').trim(),
      passwordHash,
      role: 'ADMIN',
      roleName: 'Project Manager',
      avatarInitials: initials,
      avatarUrl: '',
      preferences: {
        lowStockAlerts: true,
        dailyLogAlerts: true,
        safetyEscalations: true,
      },
    });

    await createManagerNotification({
      managerId: user.id,
      title: 'Welcome to BuildOps Workspace',
      message: `Your isolated Project Manager workspace for ${user.companyName || trimmedName} is ready. Start by creating a project or construction site.`,
      type: 'info',
      category: 'workspace',
      link: '/projects',
      eventKey: `welcome-${user.id}`,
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
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email address already exists.',
      });
    }
    throw err;
  }
});

export const getMe = asyncHandler(async (req, res) => {
  return res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, companyName, phone, avatarUrl, preferences } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, error: 'Full name is required.' });
  }

  if (!email || !String(email).trim()) {
    return res.status(400).json({ success: false, error: 'Email address is required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }

  if (normalizedEmail !== req.user.email) {
    const duplicate = await User.findOne({
      email: normalizedEmail,
      id: { $ne: req.user.id },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: 'Another account with this email address already exists.',
      });
    }
  }

  const trimmedName = String(name).trim();
  const updateFields = {
    name: trimmedName,
    email: normalizedEmail,
    avatarInitials: computeInitials(trimmedName),
  };

  if (companyName !== undefined) {
    updateFields.companyName = String(companyName || '').trim();
  }
  if (phone !== undefined) {
    updateFields.phone = String(phone || '').trim();
  }
  if (avatarUrl !== undefined) {
    const cleanAvatar = String(avatarUrl || '').trim();
    if (cleanAvatar.length > 500000) {
      return res.status(400).json({ success: false, error: 'Profile image is too large (max ~350KB).' });
    }
    updateFields.avatarUrl = cleanAvatar;
  }
  if (preferences && typeof preferences === 'object') {
    updateFields.preferences = {
      lowStockAlerts: preferences.lowStockAlerts !== undefined ? Boolean(preferences.lowStockAlerts) : req.user.preferences?.lowStockAlerts ?? true,
      dailyLogAlerts: preferences.dailyLogAlerts !== undefined ? Boolean(preferences.dailyLogAlerts) : req.user.preferences?.dailyLogAlerts ?? true,
      safetyEscalations: preferences.safetyEscalations !== undefined ? Boolean(preferences.safetyEscalations) : req.user.preferences?.safetyEscalations ?? true,
    };
  }

  try {
    const updatedUser = await User.findOneAndUpdate(
      { id: req.user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (trimmedName !== req.user.name) {
      await Project.updateMany({ managerId: req.user.id }, { $set: { manager: trimmedName } });
    }

    return res.json({
      success: true,
      user: updatedUser.toJSON(),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'Another account with this email address already exists.',
      });
    }
    throw err;
  }
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: 'Current password and new password are required.',
    });
  }

  const passwordError = validatePasswordStrength(newPassword);
  if (passwordError) {
    return res.status(400).json({ success: false, error: passwordError });
  }

  if (confirmPassword !== undefined && String(newPassword) !== String(confirmPassword)) {
    return res.status(400).json({ success: false, error: 'New passwords do not match.' });
  }

  const user = await User.findOne({ id: req.user.id });
  if (!user) {
    return res.status(404).json({ success: false, error: 'User account not found.' });
  }

  const isMatch = await user.comparePassword(String(currentPassword));
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  await user.save();

  return res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ success: false, error: 'Email address is required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }

  const user = await User.findOne({ email: normalizedEmail });

  return res.json({
    success: true,
    message: user
      ? `Password reset instructions dispatched for ${normalizedEmail}.`
      : 'If an account matches this email, password reset instructions have been sent.',
  });
});
