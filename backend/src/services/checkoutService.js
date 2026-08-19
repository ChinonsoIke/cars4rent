const bookingRepository = require('../repositories/bookingRepository');
const agreementRepository = require('../repositories/agreementRepository');
const vehicleRepository = require('../repositories/vehicleRepository');
const { invoiceRepository, auditRepository } = require('../repositories/paymentRepository');
const { AppError } = require('../utils/errors');
const { parseJson } = require('../utils/helpers');
const { serializeBooking } = require('./bookingService');

class CheckoutService {
  async lookup(idOrRef) {
    const booking = idOrRef.startsWith('C4R-')
      ? await bookingRepository.findByReference(idOrRef)
      : await bookingRepository.findById(idOrRef);
    if (!booking) throw new AppError(404, 'Booking not found');
    return serializeBooking(booking);
  }

  async checkout(staffId, payload) {
    const booking = await this.lookup(payload.reference || payload.bookingId);
    if (booking.status !== 'PAID') {
      throw new AppError(409, 'Checkout is only allowed for paid bookings');
    }
    if (!payload.licenseVerified) {
      throw new AppError(403, 'Checkout blocked: a valid driver licence must be verified at the counter');
    }

    const existing = await agreementRepository.findByBookingId(booking.id);
    if (existing) throw new AppError(409, 'This booking has already been checked out');

    const conditionOut = payload.conditionOut || [];
    const agreement = await agreementRepository.create({
      bookingId: booking.id,
      customerId: booking.customerId,
      vehicleId: booking.vehicleId,
      depositAmount: Number(payload.depositAmount) || 300,
      odometerOut: Number(payload.odometerOut),
      fuelLevelOut: payload.fuelLevelOut || 'FULL',
      conditionOut: JSON.stringify(conditionOut),
      licenseVerified: true,
      checkoutAt: new Date(),
    });

    await bookingRepository.update(booking.id, { status: 'ACTIVE' });
    await vehicleRepository.update(booking.vehicleId, {
      status: 'ON_RENT',
      odometer: Number(payload.odometerOut),
    });
    await invoiceRepository.create({
      bookingId: booking.id,
      type: 'CHECKOUT',
      lineItems: JSON.stringify([
        { label: 'Security deposit hold', amount: agreement.depositAmount },
        { label: 'Prepaid rental', amount: booking.totalAmount },
      ]),
      subtotal: booking.totalAmount,
      taxAmount: 0,
      total: booking.totalAmount,
    });
    await auditRepository.create({
      actorId: staffId,
      action: 'CHECKOUT',
      entity: 'RentalAgreement',
      entityId: agreement.id,
      details: { reference: booking.reference },
    });

    return this.lookup(booking.id);
  }

  async checkin(staffId, payload) {
    const booking = await this.lookup(payload.reference || payload.bookingId);
    if (booking.status !== 'ACTIVE' || !booking.agreement) {
      throw new AppError(409, 'Check-in requires an active rental agreement');
    }

    const odometerIn = Number(payload.odometerIn);
    const odometerOut = booking.agreement.odometerOut;
    if (odometerIn < odometerOut) {
      throw new AppError(400, 'Return odometer cannot be lower than checkout reading');
    }

    const days = Math.max(
      1,
      Math.ceil((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (86400000))
    );
    const allowedKm = booking.vehicle.mileageAllowanceKm * days;
    const driven = odometerIn - odometerOut;
    const excessKm = Math.max(0, driven - allowedKm);
    const excessCharge = +(excessKm * booking.vehicle.excessMileageRate).toFixed(2);

    const lateMs = Date.now() - new Date(booking.returnAt).getTime();
    const lateDays = lateMs > 0 ? Math.ceil(lateMs / 86400000) : 0;
    const lateFee = +(lateDays * booking.vehicle.dailyRate).toFixed(2);

    const damageCharge = Number(payload.damageCharge) || 0;
    const extraCharges = +(excessCharge + lateFee + damageCharge).toFixed(2);
    const notes = [];
    if (excessCharge) notes.push(`Excess mileage ${excessKm} km: $${excessCharge.toFixed(2)}`);
    if (lateFee) notes.push(`Late return ${lateDays} day(s): $${lateFee.toFixed(2)}`);
    if (damageCharge) notes.push(`Damage: $${damageCharge.toFixed(2)}`);

    await agreementRepository.update(booking.agreement.id, {
      odometerIn,
      fuelLevelIn: payload.fuelLevelIn || 'FULL',
      conditionIn: JSON.stringify(payload.conditionIn || []),
      extraCharges,
      extraChargeNotes: notes.join('; ') || null,
      checkinAt: new Date(),
    });

    await invoiceRepository.create({
      bookingId: booking.id,
      type: 'FINAL',
      lineItems: JSON.stringify([
        { label: 'Prepaid rental', amount: booking.totalAmount },
        { label: 'Excess mileage', amount: excessCharge },
        { label: 'Late fee', amount: lateFee },
        { label: 'Damage', amount: damageCharge },
      ]),
      subtotal: booking.totalAmount + extraCharges,
      taxAmount: 0,
      total: booking.totalAmount + extraCharges,
    });

    const nextStatus = payload.sendToMaintenance ? 'UNDER_MAINTENANCE' : 'AVAILABLE';
    await bookingRepository.update(booking.id, { status: 'COMPLETED' });
    await vehicleRepository.update(booking.vehicleId, {
      status: nextStatus,
      odometer: odometerIn,
    });
    await auditRepository.create({
      actorId: staffId,
      action: 'CHECKIN',
      entity: 'Booking',
      entityId: booking.id,
      details: { extraCharges, nextStatus },
    });

    return this.lookup(booking.id);
  }
}

module.exports = new CheckoutService();
