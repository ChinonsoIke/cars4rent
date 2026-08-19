const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('CUSTOMER', 'ADMIN'));
router.post('/', bookingController.create);
router.get('/', bookingController.mine);
router.get('/:id', bookingController.getOne);
router.post('/:id/pay', bookingController.pay);
router.patch('/:id', bookingController.modify);
router.post('/:id/cancel', bookingController.cancel);

module.exports = router;
