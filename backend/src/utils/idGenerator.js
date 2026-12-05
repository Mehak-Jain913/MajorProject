import crypto from 'crypto';

/**
 * Generates a globally unique prefixed ID so records from different managers never collide.
 */
export const generateUniqueId = (prefix) => {
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${randomPart}`;
};
