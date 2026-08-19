jest.mock('../src/repositories/bookingRepository');
jest.mock('../src/repositories/vehicleRepository');
jest.mock('../src/repositories/locationRepository');
jest.mock('../src/repositories/userRepository');
jest.mock('../src/repositories/agreementRepository');
jest.mock('../src/repositories/paymentRepository', () => ({
  paymentRepository: { create: jest.fn() },
  invoiceRepository: { create: jest.fn() },
  auditRepository: { create: jest.fn() },
}));

const bookingRepository = require('../src/repositories/bookingRepository');
const vehicleRepository = require('../src/repositories/vehicleRepository');
const agreementRepository = require('../src/repositories/agreementRepository');
const { invoiceRepository } = require('../src/repositories/paymentRepository');
const fleetService = require('../src/services/fleetService');
const checkoutService = require('../src/services/checkoutService');

describe('FleetService retire rule', () => {
  test('prevents retiring a vehicle with upcoming bookings', async () => {
    vehicleRepository.findById.mockResolvedValue({ id: 'v1', registrationPlate: 'C4R-1' });
    bookingRepository.upcomingOrActiveForVehicle.mockResolvedValue([{ id: 'b1' }]);
    await expect(fleetService.update('admin', 'v1', { status: 'RETIRED' })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe('CheckoutService licence rule', () => {
  test('blocks checkout when licence is not verified', async () => {
    bookingRepository.findByReference.mockResolvedValue({
      id: 'b1',
      status: 'PAID',
      reference: 'C4R-1',
      customerId: 'c1',
      vehicleId: 'v1',
      addOns: '[]',
      invoices: [],
      vehicle: { features: '[]' },
    });
    await expect(
      checkoutService.checkout('staff', { reference: 'C4R-1', licenseVerified: false })
    ).rejects.toMatchObject({ status: 403 });
  });
});
