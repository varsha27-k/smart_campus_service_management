const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Checks the token and attaches the user to req.user
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in' });

  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.query(
      'SELECT id, name, email, role, department, usn FROM users WHERE id = ?', [id]
    );
    if (!rows.length) return res.status(401).json({ error: 'User no longer exists' });
    req.user = rows[0];
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Allows only the listed roles, e.g. authorize('staff', 'admin')
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ error: 'You are not allowed to do this' });

module.exports = { authenticate, authorize };