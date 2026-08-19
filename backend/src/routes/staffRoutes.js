const express = require('express');
const checkoutController = require('../controllers/checkoutController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('STAFF', 'FLEET_MANAGER', 'MANAGER', 'ADMIN'));
router.get('/lookup', checkoutController.lookup);
router.post('/checkout', checkoutController.checkout);
router.post('/checkin', checkoutController.checkin);

module.exports = router;
