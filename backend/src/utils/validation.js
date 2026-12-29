import mongoose from 'mongoose';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isNonEmptyString(value, min = 1, max = Infinity) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max;
}

export function isValidEmail(value) {
  return (
    typeof value === 'string' &&
    value.trim().length <= 120 &&
    EMAIL_PATTERN.test(value.trim())
  );
}

/**
 * Bcrypt truncates inputs beyond 72 UTF-8 bytes, so enforce both minimum
 * length and the 72-byte ceiling while rejecting whitespace-only passwords.
 */
export function isValidPassword(value) {
  if (typeof value !== 'string') return false;
  if (value.trim().length < 8) return false;
  return Buffer.byteLength(value, 'utf8') <= 72;
}

export function isValidObjectId(value) {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parsePositiveInt(value, fallback, max = 10000) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}
