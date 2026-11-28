require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });

  const schema = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8');
  await conn.query(schema);
  console.log('Tables ready');

  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM users');
  if (rows[0].n === 0) {
    const users = [
      ['Admin', 'admin@campus.edu', 'admin123', 'admin', null, null],
      ['Exam Section Staff', 'exam@campus.edu', 'staff123', 'staff', 'Examination', null],
      ['Office Staff', 'office@campus.edu', 'staff123', 'staff', 'Administration', null],
      ['Principal Office Staff', 'principal@campus.edu', 'staff123', 'staff', 'Principal Office', null],
      ['Demo Student', 'student@campus.edu', 'student123', 'student', null, '4XX23CS001'],
    ];
    for (const [name, email, pw, role, dept, usn] of users) {
      const hash = await bcrypt.hash(pw, 10);
      await conn.query(
        'INSERT INTO users (name,email,password_hash,role,department,usn) VALUES (?,?,?,?,?,?)',
        [name, email, hash, role, dept, usn]
      );
    }
    console.log('Demo users added');
  }

  await conn.end();
})().catch(e => { console.error(e.message); process.exit(1); });