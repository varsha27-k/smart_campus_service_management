const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (req, file, cb) =>
    cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
});

const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];

module.exports = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true);
    cb(Object.assign(new Error('Only PDF, JPG or PNG files are allowed'), { status: 400 }));
  },
});