const { asyncHandler } = require('../utils/errors');
const vehicleService = require('../services/vehicleService');
const bookingService = require('../services/bookingService');

exports.search = asyncHandler(async (req, res) => {
  const vehicles = await vehicleService.search(req.query);
  res.json({ vehicles });
});

exports.getOne = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.getById(req.params.id, req.query);
  res.json({ vehicle });
});

exports.locations = asyncHandler(async (req, res) => {
  const locations = await vehicleService.locations();
  res.json({ locations });
});

exports.addOns = asyncHandler(async (req, res) => {
  res.json({ addOns: bookingService.addOns() });
});
