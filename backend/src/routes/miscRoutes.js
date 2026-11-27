const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const notif = require('../controllers/notificationController');
const { stats } = require('../controllers/statsController');
const users = require('../controllers/userController');
const requests = require('../controllers/requestController');

router.use(authenticate);

router.get('/notifications', notif.list);
router.post('/notifications/read', notif.markAllRead);
router.post('/notifications/:id/read', notif.markRead);

router.get('/stats', authorize('staff', 'admin'), stats);
router.get('/activity', requests.recentActivity);

router.get('/users', authorize('admin'), users.list);
router.post('/users', authorize('admin'), users.create);

module.exports = router;