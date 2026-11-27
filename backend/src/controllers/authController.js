const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const ADMIN_SETUP_LOCK = 'smart_campus_initial_admin_setup';
const MIN_PASSWORD_LENGTH = 12;

const makeToken = (id) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });
};

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const passwordIsValid = (password) =>
  typeof password === 'string' &&
  password.length >= MIN_PASSWORD_LENGTH &&
  Buffer.byteLength(password, 'utf8') <= 72;

exports.setupStatus = async (req, res) => {
  const [[admin]] = await db.query("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
  const setupRequired = Number(admin.count) === 0;
  const setupKey = process.env.ADMIN_SETUP_KEY || '';
  const setupAvailable = Boolean(process.env.JWT_SECRET) && /^[a-f0-9]{64}$/i.test(setupKey);
  res.json({ setupRequired, setupAvailable: setupRequired && setupAvailable });
};

exports.setupAdmin = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = req.body.password;
  const providedSetupKey = String(req.body.setup_key || '');
  const configuredSetupKey = process.env.ADMIN_SETUP_KEY || '';

  if (name.length < 2 || name.length > 100)
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters' });
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Enter a valid email address' });
  if (!passwordIsValid(password))
    return res.status(400).json({ error: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes' });
  if (!process.env.JWT_SECRET)
    return res.status(503).json({ error: 'Authentication is not configured on the server' });
  const connection = await db.getConnection();
  let lockAcquired = false;
  try {
    const [lockRows] = await connection.query('SELECT GET_LOCK(?, 5) AS acquired', [ADMIN_SETUP_LOCK]);
    lockAcquired = Number(lockRows[0].acquired) === 1;
    if (!lockAcquired)
      return res.status(503).json({ error: 'Admin setup is busy. Please try again shortly.' });

    const [[admin]] = await connection.query("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
    if (Number(admin.count) > 0)
      return res.status(409).json({ error: 'Initial admin setup is already complete' });

    if (!/^[a-f0-9]{64}$/i.test(configuredSetupKey))
      return res.status(503).json({ error: 'Initial admin setup is not configured on the server' });
    if (!/^[a-f0-9]{64}$/i.test(providedSetupKey) ||
        !crypto.timingSafeEqual(Buffer.from(providedSetupKey, 'hex'), Buffer.from(configuredSetupKey, 'hex')))
      return res.status(403).json({ error: 'Invalid initial setup key' });

    const [existing] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length)
      return res.status(409).json({ error: 'Email is already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)',
      [name, email, passwordHash, 'admin']);
    res.status(201).json({ ok: true });
  } finally {
    try {
      if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [ADMIN_SETUP_LOCK]);
    } finally {
      connection.release();
    }
  }
};

exports.register = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = req.body.password;
  const usn = String(req.body.usn || '').trim().toUpperCase();
  if (name.length < 2 || name.length > 100)
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters' });
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Enter a valid email address' });
  if (!passwordIsValid(password))
    return res.status(400).json({ error: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes' });
  if (usn.length > 20)
    return res.status(400).json({ error: 'USN must be 20 characters or fewer' });
  if (!process.env.JWT_SECRET)
    return res.status(503).json({ error: 'Authentication is not configured on the server' });

  const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (exists.length) return res.status(409).json({ error: 'Email already registered' });

  const hash = await bcrypt.hash(password, 12);
  const [result] = await db.query(
    'INSERT INTO users (name, email, password_hash, role, usn) VALUES (?,?,?,?,?)',
    [name, email, hash, 'student', usn || null]
  );
  res.status(201).json({
    token: makeToken(result.insertId),
    user: { id: result.insertId, name, role: 'student' },
  });
};

exports.login = async (req, res) => {
  if (!process.env.JWT_SECRET)
    return res.status(503).json({ error: 'Authentication is not configured on the server' });
  const { email, password } = req.body;
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [normalizeEmail(email)]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(String(password || ''), user.password_hash)))
    return res.status(401).json({ error: 'Invalid email or password' });
  const [preferences] = await db.query(
    'SELECT request_notifications, activity_reminders FROM user_preferences WHERE user_id = ?',
    [user.id]);
  const prefs = preferences[0] || { request_notifications: 1, activity_reminders: 1 };

  res.json({
    token: makeToken(user.id),
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      department: user.department,
      usn: user.usn,
      email: user.email,
      request_notifications: Boolean(prefs.request_notifications),
      activity_reminders: Boolean(prefs.activity_reminders),
    },
  });
};

exports.me = async (req, res) => {
  const [preferences] = await db.query(
    'SELECT request_notifications, activity_reminders FROM user_preferences WHERE user_id = ?',
    [req.user.id]);
  const prefs = preferences[0] || { request_notifications: 1, activity_reminders: 1 };
  res.json({
    ...req.user,
    request_notifications: Boolean(prefs.request_notifications),
    activity_reminders: Boolean(prefs.activity_reminders),
  });
};

exports.updateProfile = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const usn = String(req.body.usn || '').trim().toUpperCase();
  const requestNotifications = req.body.request_notifications !== false;
  const activityReminders = req.body.activity_reminders !== false;
  if (name.length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters' });
  if (usn.length > 20) return res.status(400).json({ error: 'USN must be 20 characters or fewer' });

  await db.query(
    'UPDATE users SET name = ?, usn = ? WHERE id = ?',
    [name, req.user.role === 'student' ? (usn || null) : req.user.usn, req.user.id]);

  const [rows] = await db.query(
    'SELECT id, name, email, role, department, usn FROM users WHERE id = ?', [req.user.id]);
  await db.query(
    `INSERT INTO user_preferences (user_id, request_notifications, activity_reminders)
     VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE request_notifications = VALUES(request_notifications),
                             activity_reminders = VALUES(activity_reminders)`,
    [req.user.id, requestNotifications, activityReminders]);
  res.json({
    ...rows[0],
    request_notifications: requestNotifications,
    activity_reminders: activityReminders,
  });
};

exports.changePassword = async (req, res) => {
  const currentPassword = req.body.current_password;
  const newPassword = req.body.new_password;
  if (typeof currentPassword !== 'string' || !currentPassword)
    return res.status(400).json({ error: 'Enter your current password' });
  if (!passwordIsValid(newPassword))
    return res.status(400).json({ error: 'New password must be at least 12 characters and no more than 72 UTF-8 bytes' });
  if (currentPassword === newPassword)
    return res.status(400).json({ error: 'New password must be different from the current password' });

  const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash)))
    return res.status(401).json({ error: 'Current password is incorrect' });

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.user.id]);
  res.json({ ok: true });
};