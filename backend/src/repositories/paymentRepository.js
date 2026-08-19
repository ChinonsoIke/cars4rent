const prisma = require('../config/prisma');

class PaymentRepository {
  create(data) {
    return prisma.payment.create({ data });
  }
}

class InvoiceRepository {
  create(data) {
    return prisma.invoice.create({ data });
  }

  listByBooking(bookingId) {
    return prisma.invoice.findMany({ where: { bookingId }, orderBy: { createdAt: 'asc' } });
  }
}

class AuditRepository {
  create({ actorId, action, entity, entityId, details }) {
    return prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action,
        entity,
        entityId: entityId || null,
        details: details ? JSON.stringify(details) : null,
      },
    });
  }
}

module.exports = {
  paymentRepository: new PaymentRepository(),
  invoiceRepository: new InvoiceRepository(),
  auditRepository: new AuditRepository(),
};
