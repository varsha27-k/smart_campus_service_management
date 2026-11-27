const db = require('../config/db');

exports.stats = async (req, res) => {
  const u = req.user;
  // Staff only see their own department; admin sees everything
  const scoped = u.role === 'staff';
  const where = scoped ? 'WHERE department = ?' : '';
  const params = scoped ? [u.department] : [];
  const and = (cond) => (where ? `${where} AND ${cond}` : `WHERE ${cond}`);

  const groupBy = async (col) => {
    const [rows] = await db.query(
      `SELECT ${col} AS k, COUNT(*) AS n FROM requests ${where} GROUP BY ${col}`, params);
    return Object.fromEntries(rows.map((r) => [r.k, r.n]));
  };

  const byStatus = await groupBy('status');
  const byService = await groupBy('service');
  const byDepartment = await groupBy('department');
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const [[studentCount]] = await db.query(
    "SELECT COUNT(*) AS n FROM users WHERE role = 'student'");

  const [[avg]] = await db.query(
    `SELECT AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) / 60 AS hrs
     FROM requests ${and("status = 'Completed'")}`, params);

  const [[late]] = await db.query(
    `SELECT COUNT(*) AS n FROM requests
     ${and("status NOT IN ('Completed','Rejected') AND updated_at < NOW() - INTERVAL 48 HOUR")}`, params);

  res.json({
    total, byStatus, byService, byDepartment,
    totalStudents: studentCount.n,
    avgHours: avg.hrs ? Number(Number(avg.hrs).toFixed(1)) : 0,
    delayed: late.n,
  });
};