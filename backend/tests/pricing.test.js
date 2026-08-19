const { priceQuote } = require('../src/services/bookingService');
const { daysBetween, ageFromDob, hoursUntil } = require('../src/utils/helpers');

describe('pricing and duration rules', () => {
  test('enforces a minimum rental of 1 day', () => {
    const start = new Date('2026-08-20T10:00:00Z');
    const end = new Date('2026-08-20T16:00:00Z');
    expect(daysBetween(start, end)).toBe(1);
  });

  test('quotes base rate, add-ons, and 10% tax', () => {
    const quote = priceQuote({
      dailyRate: 100,
      pickupAt: '2026-08-20T10:00:00Z',
      returnAt: '2026-08-23T10:00:00Z',
      addOnCodes: ['GPS'],
    });
    expect(quote.days).toBe(3);
    expect(quote.baseAmount).toBe(300);
    expect(quote.addOnAmount).toBe(24);
    expect(quote.taxAmount).toBe(32.4);
    expect(quote.totalAmount).toBe(356.4);
  });
});

describe('eligibility', () => {
  test('computes age from date of birth', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 21);
    dob.setDate(dob.getDate() - 1);
    expect(ageFromDob(dob)).toBeGreaterThanOrEqual(21);
  });
});

describe('cancellation policy', () => {
  test('full refund window is more than 48 hours before pickup', () => {
    const pickup = new Date(Date.now() + 72 * 3600 * 1000);
    expect(hoursUntil(pickup)).toBeGreaterThan(48);
  });

  test('50% charge window is within 48 hours of pickup', () => {
    const pickup = new Date(Date.now() + 24 * 3600 * 1000);
    expect(hoursUntil(pickup)).toBeLessThanOrEqual(48);
  });
});
