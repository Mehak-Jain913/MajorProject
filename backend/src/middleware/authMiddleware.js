import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

/**
 * Verifies the Bearer JWT and attaches the authenticated user to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Authentication required. Please sign in.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ success: false, error: 'Authentication token is missing.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'buildops_dev_secret_change_in_production_2026');
    const user = await User.findOne({ id: decoded.id }).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, error: 'Session is no longer valid. Please sign in again.' });
    }

    req.user = user;
    req.managerId = user.id;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired authentication token.' });
  }
};

/**
 * Restricts route access to authenticated Project Managers.
 */
export const requireProjectManager = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      error: 'Access restricted to registered Project Managers.',
    });
  }
  next();
};

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: 'You do not have permission to perform this action.',
    });
  }
  next();
};
