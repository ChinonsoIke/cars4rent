const prisma = require('../config/prisma');
const { parseJson } = require('../utils/helpers');

class ReportService {
  async dashboard(from, to) {
    const start = from ? new Date(from) : new Date(Date.now() - 90 * 86400000);
    const end = to ? new Date(to) : new Date();

    const [bookings, vehicles, users] = await Promise.all([
      prisma.booking.findMany({
        where: { createdAt: { gte: start, lte: end } },
        include: { vehicle: true, customer: true, payments: true },
      }),
      prisma.vehicle.findMany(),
      prisma.user.findMany({ where: { role: 'CUSTOMER' } }),
    ]);

    const paidLike = bookings.filter((b) => ['PAID', 'ACTIVE', 'COMPLETED'].includes(b.status));
    const revenue = paidLike.reduce((sum, b) => sum + b.totalAmount - (b.refundAmount || 0), 0);
    const cancelled = bookings.filter((b) => b.status === 'CANCELLED').length;

    const byStatus = vehicles.reduce((acc, v) => {
      acc[v.status] = (acc[v.status] || 0) + 1;
      return acc;
    }, {});
    const onRent = vehicles.filter((v) => v.status === 'ON_RENT').length;
    const utilisation = vehicles.length ? +((onRent / vehicles.length) * 100).toFixed(1) : 0;

    const trendsMap = {};
    for (const b of bookings) {
      const key = b.createdAt.toISOString().slice(0, 10);
      if (!trendsMap[key]) trendsMap[key] = { date: key, bookings: 0, revenue: 0 };
      trendsMap[key].bookings += 1;
      if (['PAID', 'ACTIVE', 'COMPLETED'].includes(b.status)) {
        trendsMap[key].revenue += b.totalAmount - (b.refundAmount || 0);
      }
    }
    const trends = Object.values(trendsMap).sort((a, b) => a.date.localeCompare(b.date));

    const categoryRevenue = {};
    for (const b of paidLike) {
      const cat = b.vehicle?.category || 'OTHER';
      categoryRevenue[cat] = (categoryRevenue[cat] || 0) + b.totalAmount;
    }

    return {
      range: { from: start, to: end },
      kpis: {
        bookingCount: bookings.length,
        revenue: +revenue.toFixed(2),
        cancelled,
        customers: users.length,
        fleetSize: vehicles.length,
        utilisation,
      },
      fleetByStatus: byStatus,
      categoryRevenue: Object.entries(categoryRevenue).map(([category, amount]) => ({
        category,
        amount: +amount.toFixed(2),
      })),
      trends,
      recentBookings: bookings.slice(0, 12).map((b) => ({
        id: b.id,
        reference: b.reference,
        status: b.status,
        totalAmount: b.totalAmount,
        customer: `${b.customer.firstName} ${b.customer.lastName}`,
        vehicle: `${b.vehicle.make} ${b.vehicle.model}`,
        createdAt: b.createdAt,
      })),
    };
  }
}

module.exports = new ReportService();
