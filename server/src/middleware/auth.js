import jwt from 'jsonwebtoken';

export function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'dev-secret-change-me', {
    expiresIn: '7d',
  });
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Unauthorized. Please log in.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me');
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

export function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin) {
    const allowed = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
    const ok = allowed.some((a) => origin.startsWith(a.trim())) || origin.includes('localhost:5173') || origin.includes('127.0.0.1:5173');
    if (!ok) return res.status(403).json({ message: 'Forbidden: invalid origin.' });
  }
  next();
}
