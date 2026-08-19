const env = require('../config/env');
const bookingRepository = require('../repositories/bookingRepository');
const vehicleRepository = require('../repositories/vehicleRepository');
const locationRepository = require('../repositories/locationRepository');
const userRepository = require('../repositories/userRepository');
const { paymentRepository, invoiceRepository, auditRepository } = require('../repositories/paymentRepository');
const paymentGateway = require('../adapters/paymentGateway');
const email = require('../adapters/email');
const { AppError } = require('../utils/errors');
const {
  ADD_ONS,
  ageFromDob,
  bookingReference,
  daysBetween,
  hoursUntil,
  parseJson,
} = require('../utils/helpers');

function priceQuote({ dailyRate, pickupAt, returnAt, addOnCodes = [] }) {
  const days = daysBetween(pickupAt, returnAt);
  const selected = ADD_ONS.filter((a) => addOnCodes.includes(a.code));
  const baseAmount = +(dailyRate * days).toFixed(2);
  const addOnAmount = +selected.reduce((sum, a) => sum + a.dailyRate * days, 0).toFixed(2);
  const taxAmount = +((baseAmount + addOnAmount) * env.taxRate).toFixed(2);
  const totalAmount = +(baseAmount + addOnAmount + taxAmount).toFixed(2);
  return { days, selected, baseAmount, addOnAmount, taxAmount, totalAmount };
}

function serializeBooking(booking) {
  if (!booking) return null;
  return {
    ...booking,
    addOns: parseJson(booking.addOns, []),
    vehicle: booking.vehicle
      ? { ...booking.vehicle, features: parseJson(booking.vehicle.features, []) }
      : undefined,
    agreement: booking.agreement
      ? {
          ...booking.agreement,
          conditionOut: parseJson(booking.agreement.conditionOut, []),
          conditionIn: parseJson(booking.agreement.conditionIn, null),
        }
      : booking.agreement,
    invoices: (booking.invoices || []).map((inv) => ({
      ...inv,
      lineItems: parseJson(inv.lineItems, []),
    })),
  };
}

class BookingService {
  quote({ vehicle, pickupAt, returnAt, addOnCodes }) {
    return priceQuote({
      dailyRate: vehicle.dailyRate,
      pickupAt,
      returnAt,
      addOnCodes,
    });
  }

  async create(customerId, payload) {
    const customer = await userRepository.findById(customerId);
    if (!customer) throw new AppError(404, 'Customer not found');

    const pickupAt = new Date(payload.pickupAt);
    const returnAt = new Date(payload.returnAt);
    if (!(pickupAt < returnAt)) {
      throw new AppError(400, 'Return date must be after pickup date');
    }
    if (daysBetween(pickupAt, returnAt) < 1) {
      throw new AppError(400, 'Minimum rental duration is 1 day');
    }

    const vehicle = await vehicleRepository.findById(payload.vehicleId);
    if (!vehicle || ['RETIRED', 'UNDER_MAINTENANCE'].includes(vehicle.status)) {
      throw new AppError(409, 'This vehicle is not available');
    }

    const age = ageFromDob(customer.dateOfBirth);
    const minAge = vehicle.minAge || 21;
    if (age == null || age < minAge) {
      throw new AppError(403, `Customers must be at least ${minAge} to book this vehicle`);
    }
    if (!customer.licenceExpiry || new Date(customer.licenceExpiry) < pickupAt) {
      throw new AppError(403, 'A valid, unexpired driver licence is required');
    }

    const pickupLocation = await locationRepository.findById(payload.pickupLocationId || vehicle.locationId);
    const returnLocation = await locationRepository.findById(payload.returnLocationId || vehicle.locationId);
    if (!pickupLocation || !returnLocation) throw new AppError(400, 'Invalid rental location');

    const clashes = await bookingRepository.overlapping({
      vehicleId: vehicle.id,
      pickupAt,
      returnAt,
    });
    if (clashes.length) {
      throw new AppError(409, 'This vehicle is no longer available for those dates. Choose another vehicle or dates.');
    }

    const addOnCodes = payload.addOnCodes || [];
    const quote = priceQuote({
      dailyRate: vehicle.dailyRate,
      pickupAt,
      returnAt,
      addOnCodes,
    });

    const booking = await bookingRepository.create({
      reference: bookingReference(),
      customerId,
      vehicleId: vehicle.id,
      pickupLocationId: pickupLocation.id,
      returnLocationId: returnLocation.id,
      pickupAt,
      returnAt,
      status: 'PENDING_PAYMENT',
      addOns: JSON.stringify(quote.selected),
      baseAmount: quote.baseAmount,
      addOnAmount: quote.addOnAmount,
      taxAmount: quote.taxAmount,
      totalAmount: quote.totalAmount,
      expiresAt: new Date(Date.now() + env.paymentTimeoutMinutes * 60 * 1000),
    });

    await vehicleRepository.update(vehicle.id, { status: 'RESERVED' });
    await auditRepository.create({
      actorId: customerId,
      action: 'BOOKING_CREATED',
      entity: 'Booking',
      entityId: booking.id,
      details: { reference: booking.reference },
    });
    await email.send({
      to: customer.email,
      subject: `Booking ${booking.reference} created — complete payment`,
      body: `Your reservation is held for ${env.paymentTimeoutMinutes} minutes. Total due: $${quote.totalAmount.toFixed(2)}.`,
    });

    return serializeBooking(booking);
  }

  async listMine(customerId) {
    const rows = await bookingRepository.listByCustomer(customerId);
    return rows.map(serializeBooking);
  }

  async getForCustomer(customerId, idOrRef) {
    const booking = await this._load(idOrRef);
    if (booking.customerId !== customerId) throw new AppError(403, 'You cannot view this booking');
    return serializeBooking(booking);
  }

  async pay(customerId, idOrRef, card) {
    const booking = await this._load(idOrRef);
    if (booking.customerId !== customerId) throw new AppError(403, 'You cannot pay for this booking');
    await this.expireIfNeeded(booking);
    const fresh = await this._load(booking.id);
    if (fresh.status !== 'PENDING_PAYMENT') {
      throw new AppError(409, `Booking cannot be paid in status ${fresh.status}`);
    }

    const result = await paymentGateway.charge({
      amount: fresh.totalAmount,
      cardNumber: card.cardNumber,
      name: card.name,
    });

    if (!result.success) {
      await paymentRepository.create({
        bookingId: fresh.id,
        amount: fresh.totalAmount,
        method: card.method || 'CARD',
        status: 'DECLINED',
        failureReason: result.message,
      });
      throw new AppError(402, result.message || 'Payment declined');
    }

    await paymentRepository.create({
      bookingId: fresh.id,
      amount: fresh.totalAmount,
      method: card.method || 'CARD',
      status: 'CAPTURED',
      authorizationCode: result.authorizationCode,
    });

    await invoiceRepository.create({
      bookingId: fresh.id,
      type: 'PAYMENT',
      lineItems: JSON.stringify([
        { label: 'Rental', amount: fresh.baseAmount },
        { label: 'Add-ons', amount: fresh.addOnAmount },
        { label: 'Tax', amount: fresh.taxAmount },
      ]),
      subtotal: fresh.baseAmount + fresh.addOnAmount,
      taxAmount: fresh.taxAmount,
      total: fresh.totalAmount,
    });

    const updated = await bookingRepository.update(fresh.id, {
      status: 'PAID',
      expiresAt: null,
    });
    await email.send({
      to: updated.customer.email,
      subject: `Payment received — ${updated.reference}`,
      body: `Thank you. Booking ${updated.reference} is confirmed. Amount: $${updated.totalAmount.toFixed(2)}. Auth: ${result.authorizationCode}.`,
    });
    return serializeBooking(updated);
  }

  async modify(customerId, idOrRef, payload) {
    const booking = await this._load(idOrRef);
    if (booking.customerId !== customerId) throw new AppError(403, 'You cannot modify this booking');
    if (!['PAID', 'PENDING_PAYMENT'].includes(booking.status)) {
      throw new AppError(409, 'Only unpaid or paid bookings can be modified');
    }
    if (hoursUntil(booking.pickupAt) < 24) {
      throw new AppError(409, 'Modifications are not allowed within 24 hours of pickup');
    }

    const pickupAt = new Date(payload.pickupAt || booking.pickupAt);
    const returnAt = new Date(payload.returnAt || booking.returnAt);
    const addOnCodes = payload.addOnCodes || parseJson(booking.addOns, []).map((a) => a.code);

    const clashes = await bookingRepository.overlapping({
      vehicleId: booking.vehicleId,
      pickupAt,
      returnAt,
      excludeId: booking.id,
    });
    if (clashes.length) throw new AppError(409, 'Those dates overlap another reservation');

    const quote = priceQuote({
      dailyRate: booking.vehicle.dailyRate,
      pickupAt,
      returnAt,
      addOnCodes,
    });
    const updated = await bookingRepository.update(booking.id, {
      pickupAt,
      returnAt,
      addOns: JSON.stringify(quote.selected),
      baseAmount: quote.baseAmount,
      addOnAmount: quote.addOnAmount,
      taxAmount: quote.taxAmount,
      totalAmount: quote.totalAmount,
    });
    return serializeBooking(updated);
  }

  async cancel(customerId, idOrRef) {
    const booking = await this._load(idOrRef);
    if (booking.customerId !== customerId) throw new AppError(403, 'You cannot cancel this booking');
    if (!['PAID', 'PENDING_PAYMENT'].includes(booking.status)) {
      throw new AppError(409, 'This booking cannot be cancelled');
    }

    let refundAmount = 0;
    if (booking.status === 'PAID') {
      const hours = hoursUntil(booking.pickupAt);
      refundAmount = hours > 48 ? booking.totalAmount : +(booking.totalAmount * 0.5).toFixed(2);
      const lastPay = (booking.payments || []).find((p) => p.status === 'CAPTURED');
      if (lastPay) {
        await paymentGateway.refund({
          amount: refundAmount,
          authorizationCode: lastPay.authorizationCode,
        });
      }
    }

    const updated = await bookingRepository.update(booking.id, {
      status: 'CANCELLED',
      refundAmount,
      expiresAt: null,
    });

    const stillHeld = await bookingRepository.upcomingOrActiveForVehicle(booking.vehicleId);
    if (!stillHeld.length) {
      await vehicleRepository.update(booking.vehicleId, { status: 'AVAILABLE' });
    }
    return serializeBooking(updated);
  }

  async expirePending() {
    const expired = await bookingRepository.expiredPending();
    for (const booking of expired) {
      await bookingRepository.update(booking.id, { status: 'CANCELLED' });
      const stillHeld = await bookingRepository.upcomingOrActiveForVehicle(booking.vehicleId);
      if (!stillHeld.length) {
        await vehicleRepository.update(booking.vehicleId, { status: 'AVAILABLE' });
      }
    }
    return expired.length;
  }

  async expireIfNeeded(booking) {
    if (
      booking.status === 'PENDING_PAYMENT' &&
      booking.expiresAt &&
      new Date(booking.expiresAt) < new Date()
    ) {
      await bookingRepository.update(booking.id, { status: 'CANCELLED' });
      const stillHeld = await bookingRepository.upcomingOrActiveForVehicle(booking.vehicleId);
      if (!stillHeld.length) {
        await vehicleRepository.update(booking.vehicleId, { status: 'AVAILABLE' });
      }
    }
  }

  addOns() {
    return ADD_ONS;
  }

  async _load(idOrRef) {
    const booking = idOrRef.startsWith('C4R-')
      ? await bookingRepository.findByReference(idOrRef)
      : await bookingRepository.findById(idOrRef);
    if (!booking) throw new AppError(404, 'Booking not found');
    return booking;
  }
}

module.exports = new BookingService();
module.exports.serializeBooking = serializeBooking;
module.exports.priceQuote = priceQuote;
