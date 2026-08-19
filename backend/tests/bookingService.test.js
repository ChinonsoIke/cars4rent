jest.mock('../src/repositories/bookingRepository', () => ({
  overlapping: jest.fn(),
  upcomingOrActiveForVehicle: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  findById: jest.fn(),
  findByReference: jest.fn(),
}));
jest.mock('../src/repositories/vehicleRepository', () => ({
  findById: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../src/repositories/locationRepository', () => ({
  findById: jest.fn(),
}));
jest.mock('../src/repositories/userRepository', () => ({
  findById: jest.fn(),
}));
jest.mock('../src/repositories/paymentRepository', () => ({
  paymentRepository: { create: jest.fn() },
  invoiceRepository: { create: jest.fn() },
  auditRepository: { create: jest.fn() },
}));
jest.mock('../src/adapters/email', () => ({ send: jest.fn().mockResolvedValue({}) }));
jest.mock('../src/adapters/paymentGateway', () => ({
  charge: jest.fn(),
  refund: jest.fn().mockResolvedValue({ success: true }),
}));

const bookingRepository = require('../src/repositories/bookingRepository');
const vehicleRepository = require('../src/repositories/vehicleRepository');
const locationRepository = require('../src/repositories/locationRepository');
const userRepository = require('../src/repositories/userRepository');
const bookingService = require('../src/services/bookingService');

const customer = {
  id: 'c1',
  email: 'jordan@cars4rent.com',
  dateOfBirth: new Date('1996-01-01'),
  licenceExpiry: new Date('2030-01-01'),
};

const vehicle = {
  id: 'v1',
  dailyRate: 50,
  status: 'AVAILABLE',
  locationId: 'loc1',
  minAge: 21,
};

describe('BookingService business rules', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userRepository.findById.mockResolvedValue(customer);
    vehicleRepository.findById.mockResolvedValue(vehicle);
    locationRepository.findById.mockResolvedValue({ id: 'loc1', name: 'Downtown' });
    bookingRepository.overlapping.mockResolvedValue([]);
    bookingRepository.create.mockImplementation(async (data) => ({
      ...data,
      id: 'b1',
      customer,
      vehicle,
      payments: [],
      invoices: [],
    }));
    vehicleRepository.update.mockResolvedValue(vehicle);
  });

  test('rejects overlapping reservations for the same vehicle', async () => {
    bookingRepository.overlapping.mockResolvedValue([{ id: 'other' }]);
    await expect(
      bookingService.create('c1', {
        vehicleId: 'v1',
        pickupAt: '2026-09-01T10:00:00Z',
        returnAt: '2026-09-04T10:00:00Z',
        pickupLocationId: 'loc1',
        returnLocationId: 'loc1',
      })
    ).rejects.toMatchObject({ status: 409 });
  });

  test('rejects underage customers', async () => {
    userRepository.findById.mockResolvedValue({
      ...customer,
      dateOfBirth: new Date('2010-01-01'),
    });
    await expect(
      bookingService.create('c1', {
        vehicleId: 'v1',
        pickupAt: '2026-09-01T10:00:00Z',
        returnAt: '2026-09-04T10:00:00Z',
        pickupLocationId: 'loc1',
        returnLocationId: 'loc1',
      })
    ).rejects.toMatchObject({ status: 403 });
  });

  test('creates a pending booking and reserves the vehicle', async () => {
    const booking = await bookingService.create('c1', {
      vehicleId: 'v1',
      pickupAt: '2026-09-01T10:00:00Z',
      returnAt: '2026-09-04T10:00:00Z',
      pickupLocationId: 'loc1',
      returnLocationId: 'loc1',
      addOnCodes: [],
    });
    expect(booking.status).toBe('PENDING_PAYMENT');
    expect(booking.reference).toMatch(/^C4R-/);
    expect(vehicleRepository.update).toHaveBeenCalledWith('v1', { status: 'RESERVED' });
  });

  test('blocks modification inside 24 hours of pickup', async () => {
    const pickupAt = new Date(Date.now() + 10 * 3600 * 1000);
    bookingRepository.findById.mockResolvedValue({
      id: 'b1',
      customerId: 'c1',
      status: 'PAID',
      pickupAt,
      vehicleId: 'v1',
      addOns: '[]',
      vehicle,
    });
    await expect(
      bookingService.modify('c1', 'b1', { returnAt: new Date(Date.now() + 48 * 3600 * 1000) })
    ).rejects.toMatchObject({ status: 409 });
  });
});
