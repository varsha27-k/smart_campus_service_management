const path = require('path');
const db = require('../config/db');

const SERVICES = {
  'Marks Card': 'Examination',
  'Transcript': 'Examination',
  'Bonafide Certificate': 'Administration',
  'Permission Letter': 'Administration',
  'ID Card': 'Administration',
  'Principal Signature': 'Principal Office',
  'Other Document': 'Administration',
};
const STATUSES = ['Submitted', 'Under Review', 'Info Required', 'Approved',
                  'Processing', 'Ready for Collection', 'Completed', 'Rejected'];

const notify = (userId, message) =>
  db.query('INSERT INTO notifications (user_id, message) VALUES (?,?)', [userId, message]);

// Can this user see this request?
const canSee = (u, r) =>
  u.role === 'admin' ||
  (u.role === 'student' && r.student_id === u.id) ||
  (u.role === 'staff' && r.department === u.department);

async function findRequest(req, res) {
  const [rows] = await db.query(
    `SELECT r.*, s.name AS student_name, s.usn
     FROM requests r JOIN users s ON s.id = r.student_id WHERE r.id = ?`, [req.params.id]);
  const r = rows[0];
  if (!r || !canSee(req.user, r)) {
    res.status(404).json({ error: 'Request not found' });
    return null;
  }
  return r;
}

exports.services = (req, res) => res.json({ services: SERVICES, statuses: STATUSES });

exports.create = async (req, res) => {
  const { service, details } = req.body;
  const studentName = (req.body.student_name || '').trim();
  const usn = (req.body.usn || '').trim().toUpperCase();

  const department = SERVICES[service];
  if (!department) return res.status(400).json({ error: 'Choose a valid service' });
  if (studentName.length < 2) return res.status(400).json({ error: 'Please enter the student name' });
  if (!usn || usn.length > 20) return res.status(400).json({ error: 'Please enter a valid USN (max 20 characters)' });
  if (!details || details.trim().length < 5)
    return res.status(400).json({ error: 'Please enter request details' });

  const [result] = await db.query(
    `INSERT INTO requests (student_id, student_name, usn, service, department, details, file_name, file_path)
     VALUES (?,?,?,?,?,?,?,?)`,
    [req.user.id, studentName, usn, service, department, details.trim(),
     req.file ? req.file.originalname : null, req.file ? req.file.filename : null]
  );
  const id = result.insertId;

  await db.query(
    'INSERT INTO request_history (request_id, status, note, changed_by) VALUES (?,?,?,?)',
    [id, 'Submitted', 'Request submitted', req.user.id]);

  await notify(req.user.id, `Request #${id} (${service}) submitted successfully.`);
  const [staff] = await db.query(
    "SELECT id FROM users WHERE role = 'staff' AND department = ?", [department]);
  for (const s of staff)
    await notify(s.id, `New ${service} request #${id} from ${studentName} (${usn}).`);

  res.status(201).json({ id });
};

exports.list = async (req, res) => {
  const u = req.user;
  let where = '', params = [];
  if (u.role === 'student') { where = 'WHERE r.student_id = ?'; params = [u.id]; }
  if (u.role === 'staff')   { where = 'WHERE r.department = ?'; params = [u.department]; }

  if (req.query.status) {
    where += (where ? ' AND' : 'WHERE') + ' r.status = ?';
    params.push(req.query.status);
  }
    const [rows] = await db.query(
    `SELECT r.id, r.service, r.department, r.status, r.created_at, r.updated_at,
            COALESCE(r.student_name, s.name) AS student_name,
            COALESCE(r.usn, s.usn) AS usn
     FROM requests r JOIN users s ON s.id = r.student_id
     ${where} ORDER BY r.updated_at DESC`, params);
  res.json(rows);
};

exports.getOne = async (req, res) => {
  const r = await findRequest(req, res);
  if (!r) return;
  const [history] = await db.query(
    `SELECT h.status, h.note, h.created_at, u.name AS by_name
     FROM request_history h JOIN users u ON u.id = h.changed_by
     WHERE h.request_id = ? ORDER BY h.id`, [r.id]);
  delete r.file_path; // never expose server file names
  res.json({ ...r, history });
};

exports.updateStatus = async (req, res) => {
  const r = await findRequest(req, res);
  if (!r) return;
  const { status, note } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  if (['Rejected', 'Info Required'].includes(status) && !(note || '').trim())
    return res.status(400).json({ error: 'A reason/note is required for this status' });

  await db.query('UPDATE requests SET status = ?, note = ? WHERE id = ?', [status, note || null, r.id]);
  await db.query(
    'INSERT INTO request_history (request_id, status, note, changed_by) VALUES (?,?,?,?)',
    [r.id, status, note || null, req.user.id]);
  await notify(r.student_id,
    `Request #${r.id} (${r.service}) is now "${status}".${note ? ' Note: ' + note : ''}`);
  res.json({ ok: true });
};

exports.download = async (req, res) => {
  const r = await findRequest(req, res);
  if (!r || !r.file_path) return r ? res.status(404).json({ error: 'No file attached' }) : undefined;
  res.download(path.join(__dirname, '../../uploads', r.file_path), r.file_name);
};

exports.recentActivity = async (req, res) => {
  const u = req.user;
  let where = '';
  const params = [];
  if (u.role === 'student') {
    where = 'WHERE r.student_id = ?';
    params.push(u.id);
  } else if (u.role === 'staff') {
    where = 'WHERE r.department = ?';
    params.push(u.department);
  }

  const [rows] = await db.query(
    `SELECT h.id, h.request_id, h.status, h.note, h.created_at,
            r.service, r.student_name, r.usn,
            u.name AS changed_by
     FROM request_history h
     JOIN requests r ON r.id = h.request_id
     JOIN users u ON u.id = h.changed_by
     ${where}
     ORDER BY h.created_at DESC, h.id DESC
     LIMIT 12`,
    params);
  res.json(rows);
};