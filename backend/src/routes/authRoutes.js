const router = require('express').Router();
const {
  register, login, me, updateProfile, changePassword, setupStatus, setupAdmin,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/setup-status', setupStatus);
router.post('/setup-admin', setupAdmin);
router.get('/me', authenticate, me);
router.patch('/profile', authenticate, updateProfile);
router.patch('/password', authenticate, changePassword);

module.exports = router;