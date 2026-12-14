import bcrypt from 'bcrypt';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setCookie(res, user) {
  const token = signToken(user);
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, confirmPassword } = req.body || {};
    const errors = {};
    if (!name || !String(name).trim()) errors.name = 'Please enter your full name.';
    if (!email || !EMAIL_RE.test(String(email).trim())) errors.email = 'Please enter a valid email address.';
    if (!password || String(password).length < 6) errors.password = 'Password must be at least 6 characters.';
    if (confirmPassword !== undefined && confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validation failed.', errors });

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE LOWER(email) = $1', [normalizedEmail]);
    if (existing.rows.length) return res.status(409).json({ message: 'An account with this email already exists.', errors: { email: 'An account with this email already exists.' } });

    const hash = await bcrypt.hash(String(password), 12);
    const result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id, name, email, created_at',
      [String(name).trim(), normalizedEmail, hash]
    );
    const user = result.rows[0];
    setCookie(res, user);
    res.status(201).json({ message: 'Registration successful.', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) { next(err); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const errors = {};
    if (!email || !EMAIL_RE.test(String(email).trim())) errors.email = 'Please enter a valid email address.';
    if (!password) errors.password = 'Please enter your password.';
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validation failed.', errors });

    const result = await query('SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = $1', [String(email).trim().toLowerCase()]);
    const user = result.rows[0];
    if (!user) return res.status(401).json({ message: 'Invalid email or password.' });
    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });
    setCookie(res, user);
    res.json({ message: 'Login successful.', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) { next(err); }
}

export function logout(req, res) {
  res.clearCookie('token', { path: '/' });
  res.json({ message: 'Logged out successfully.' });
}

export async function me(req, res, next) {
  try {
    const result = await query('SELECT id, name, email, created_at FROM users WHERE id = $1', [req.user.id]);
    if (!result.rows.length) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: result.rows[0] });
  } catch (err) { next(err); }
}
