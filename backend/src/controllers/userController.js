const bcrypt = require('bcryptjs');
const db = require('../config/db');

const DEPARTMENTS = ['Examination', 'Administration', 'Principal Office'];

exports.list = async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, name, email, role, department FROM users ORDER BY role, name');
  res.json(rows);
};

exports.create = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password, role, department } = req.body;
  if (name.length < 2 || name.length > 100)
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters' });
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Enter a valid email address' });
  if (typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72)
    return res.status(400).json({ error: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes' });
  if (!['staff', 'admin'].includes(role))
    return res.status(400).json({ error: 'Role must be staff or admin' });
  if (role === 'staff' && !DEPARTMENTS.includes(department))
    return res.status(400).json({ error: 'Choose a valid department for staff' });

  const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (exists.length) return res.status(409).json({ error: 'Email already exists' });

  const hash = await bcrypt.hash(password, 12);
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)',
    [name, email, hash, role, role === 'staff' ? department : null]);
  res.status(201).json({ ok: true });
};