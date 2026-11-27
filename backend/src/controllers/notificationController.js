const db = require('../config/db');

exports.list = async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
    [req.user.id]);
  res.json(rows);
};

exports.markAllRead = async (req, res) => {
  await db.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
};

exports.markRead = async (req, res) => {
  await db.query(
    'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]);
  res.json({ ok: true });
};