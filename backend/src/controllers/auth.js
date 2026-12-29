import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { fail } from '../middleware/errors.js';
import { isNonEmptyString, isValidEmail, isValidPassword } from '../utils/validation.js';

function formatUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function signToken(userId) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '2h';
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn,
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (!isNonEmptyString(name, 2, 80)) {
    fail(400, 'Full name is required (2–80 characters)');
  }
  if (!isValidEmail(email)) {
    fail(400, 'Please enter a valid email address');
  }
  if (!isValidPassword(password)) {
    fail(400, 'Password must be 8–72 characters and cannot be blank spaces');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.exists({ email: normalizedEmail });
  if (existing) {
    fail(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'employee', // Public registration is strictly limited to employees.
  });

  res.status(201).json(formatUser(user));
}

export async function login(req, res) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    fail(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !passwordMatches) {
    fail(401, 'Invalid email or password');
  }

  res.json({
    user: formatUser(user),
    token: signToken(user.id),
  });
}

export function me(req, res) {
  res.json(formatUser(req.user));
}
