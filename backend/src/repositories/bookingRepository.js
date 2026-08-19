const prisma = require('../config/prisma');

const ACTIVE_STATUSES = ['PENDING_PAYMENT', 'PAID', 'ACTIVE'];

class BookingRepository {
  findById(id) {
    return prisma.booking.findUnique({
      where: { id },
      include: this._include(),
    });
  }

  findByReference(reference) {
    return prisma.booking.findUnique({
      where: { reference },
      include: this._include(),
    });
  }

  listByCustomer(customerId) {
    return prisma.booking.findMany({
      where: { customerId },
      include: this._include(),
      orderBy: { createdAt: 'desc' },
    });
  }

  list(where = {}) {
    return prisma.booking.findMany({
      where,
      include: this._include(),
      orderBy: { createdAt: 'desc' },
    });
  }

  overlapping({ vehicleId, pickupAt, returnAt, excludeId }) {
    return prisma.booking.findMany({
      where: {
        vehicleId,
        status: { in: ACTIVE_STATUSES },
        id: excludeId ? { not: excludeId } : undefined,
        pickupAt: { lt: new Date(returnAt) },
        returnAt: { gt: new Date(pickupAt) },
      },
    });
  }

  upcomingOrActiveForVehicle(vehicleId) {
    return prisma.booking.findMany({
      where: {
        vehicleId,
        status: { in: ACTIVE_STATUSES },
        returnAt: { gte: new Date() },
      },
    });
  }

  expiredPending(now = new Date()) {
    return prisma.booking.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        expiresAt: { lte: now },
      },
    });
  }

  create(data) {
    return prisma.booking.create({ data, include: this._include() });
  }

  update(id, data) {
    return prisma.booking.update({ where: { id }, data, include: this._include() });
  }

  _include() {
    return {
      customer: true,
      vehicle: { include: { location: true } },
      pickupLocation: true,
      returnLocation: true,
      payments: true,
      invoices: true,
      agreement: true,
    };
  }
}

module.exports = new BookingRepository();
