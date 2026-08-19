const { asyncHandler } = require('../utils/errors');
const authService = require('../services/authService');

exports.register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body.email, req.body.password);
  res.json(result);
});

exports.verify = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmail(req.body.token || req.query.token);
  res.json({ user, message: 'Email verified. You can sign in now.' });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  res.json({ user });
});
