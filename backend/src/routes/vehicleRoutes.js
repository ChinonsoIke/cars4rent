const express = require('express');
const vehicleController = require('../controllers/vehicleController');

const router = express.Router();

router.get('/', vehicleController.search);
router.get('/locations', vehicleController.locations);
router.get('/addons', vehicleController.addOns);
router.get('/:id', vehicleController.getOne);

module.exports = router;
