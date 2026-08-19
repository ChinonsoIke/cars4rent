const express = require('express');
const fleetController = require('../controllers/fleetController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/vehicles',
  authenticate,
  authorize('FLEET_MANAGER', 'MANAGER', 'STAFF', 'ADMIN'),
  fleetController.list
);
router.post(
  '/vehicles',
  authenticate,
  authorize('FLEET_MANAGER', 'ADMIN'),
  fleetController.create
);
router.patch(
  '/vehicles/:id',
  authenticate,
  authorize('FLEET_MANAGER', 'ADMIN'),
  fleetController.update
);
router.get(
  '/reports',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  fleetController.dashboard
);
router.get(
  '/reports/export',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  fleetController.exportCsv
);

module.exports = router;
