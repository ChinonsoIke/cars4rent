const { asyncHandler } = require('../utils/errors');
const bookingService = require('../services/bookingService');

exports.create = asyncHandler(async (req, res) => {
  const booking = await bookingService.create(req.user.id, req.body);
  res.status(201).json({ booking });
});

exports.mine = asyncHandler(async (req, res) => {
  const bookings = await bookingService.listMine(req.user.id);
  res.json({ bookings });
});

exports.getOne = asyncHandler(async (req, res) => {
  const booking = await bookingService.getForCustomer(req.user.id, req.params.id);
  res.json({ booking });
});

exports.pay = asyncHandler(async (req, res) => {
  const booking = await bookingService.pay(req.user.id, req.params.id, req.body);
  res.json({ booking });
});

exports.modify = asyncHandler(async (req, res) => {
  const booking = await bookingService.modify(req.user.id, req.params.id, req.body);
  res.json({ booking });
});

exports.cancel = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancel(req.user.id, req.params.id);
  res.json({ booking });
});
