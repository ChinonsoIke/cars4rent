const { asyncHandler } = require('../utils/errors');
const fleetService = require('../services/fleetService');
const reportService = require('../services/reportService');

exports.list = asyncHandler(async (req, res) => {
  const vehicles = await fleetService.list();
  res.json({ vehicles });
});

exports.create = asyncHandler(async (req, res) => {
  const vehicle = await fleetService.create(req.user.id, req.body);
  res.status(201).json({ vehicle });
});

exports.update = asyncHandler(async (req, res) => {
  const vehicle = await fleetService.update(req.user.id, req.params.id, req.body);
  res.json({ vehicle });
});

exports.dashboard = asyncHandler(async (req, res) => {
  const report = await reportService.dashboard(req.query.from, req.query.to);
  res.json({ report });
});

exports.exportCsv = asyncHandler(async (req, res) => {
  const report = await reportService.dashboard(req.query.from, req.query.to);
  const lines = ['date,bookings,revenue'];
  for (const row of report.trends) {
    lines.push(`${row.date},${row.bookings},${row.revenue.toFixed(2)}`);
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="cars4rent-report.csv"');
  res.send(lines.join('\n'));
});
