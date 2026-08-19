const prisma = require('../config/prisma');

class AgreementRepository {
  findByBookingId(bookingId) {
    return prisma.rentalAgreement.findUnique({
      where: { bookingId },
      include: {
        booking: { include: { customer: true, vehicle: true, pickupLocation: true } },
        customer: true,
        vehicle: true,
      },
    });
  }

  findById(id) {
    return prisma.rentalAgreement.findUnique({
      where: { id },
      include: {
        booking: { include: { customer: true, vehicle: true, pickupLocation: true, returnLocation: true } },
        customer: true,
        vehicle: true,
      },
    });
  }

  create(data) {
    return prisma.rentalAgreement.create({
      data,
      include: { booking: true, customer: true, vehicle: true },
    });
  }

  update(id, data) {
    return prisma.rentalAgreement.update({
      where: { id },
      data,
      include: { booking: true, customer: true, vehicle: true },
    });
  }
}

module.exports = new AgreementRepository();
