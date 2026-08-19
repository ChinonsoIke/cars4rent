const { asyncHandler } = require('../utils/errors');
const checkoutService = require('../services/checkoutService');

exports.lookup = asyncHandler(async (req, res) => {
  const booking = await checkoutService.lookup(req.query.q || req.params.id);
  res.json({ booking });
});

exports.checkout = asyncHandler(async (req, res) => {
  const booking = await checkoutService.checkout(req.user.id, req.body);
  res.status(201).json({ booking });
});

exports.checkin = asyncHandler(async (req, res) => {
  const booking = await checkoutService.checkin(req.user.id, req.body);
  res.json({ booking });
});
