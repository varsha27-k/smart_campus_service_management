const router = require('express').Router();
const c = require('../controllers/requestController');
const upload = require('../middleware/upload');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/services', c.services);
router.post('/', authorize('student'), upload.single('file'), c.create);
router.get('/', c.list);
router.get('/:id', c.getOne);
router.patch('/:id/status', authorize('staff', 'admin'), c.updateStatus);
router.get('/:id/file', c.download);

module.exports = router;