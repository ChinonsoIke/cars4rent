const vehicleRepository = require('../repositories/vehicleRepository');
const locationRepository = require('../repositories/locationRepository');
const bookingRepository = require('../repositories/bookingRepository');
const { auditRepository } = require('../repositories/paymentRepository');
const { AppError } = require('../utils/errors');
const { parseJson } = require('../utils/helpers');

function decorate(vehicle) {
  return { ...vehicle, features: parseJson(vehicle.features, []) };
}

class FleetService {
  async list() {
    const vehicles = await vehicleRepository.list();
    return vehicles.map(decorate);
  }

  async create(actorId, payload) {
    if (await vehicleRepository.findByPlate(payload.registrationPlate)) {
      throw new AppError(409, 'Registration plate must be unique');
    }
    const location = await locationRepository.findById(payload.locationId);
    if (!location) throw new AppError(400, 'Invalid location');

    const vehicle = await vehicleRepository.create({
      make: payload.make,
      model: payload.model,
      year: Number(payload.year),
      color: payload.color,
      registrationPlate: payload.registrationPlate.toUpperCase(),
      category: payload.category,
      transmission: payload.transmission,
      fuelType: payload.fuelType,
      seatingCapacity: Number(payload.seatingCapacity),
      dailyRate: Number(payload.dailyRate),
      mileageAllowanceKm: Number(payload.mileageAllowanceKm) || 200,
      excessMileageRate: Number(payload.excessMileageRate) || 0.35,
      status: payload.status || 'AVAILABLE',
      features: JSON.stringify(payload.features || []),
      imageUrl: payload.imageUrl,
      odometer: Number(payload.odometer) || 0,
      minAge: payload.category === 'PREMIUM' || payload.category === 'LUXURY' ? 25 : 21,
      locationId: payload.locationId,
    });
    await auditRepository.create({
      actorId,
      action: 'VEHICLE_CREATED',
      entity: 'Vehicle',
      entityId: vehicle.id,
    });
    return decorate(vehicle);
  }

  async update(actorId, id, payload) {
    const current = await vehicleRepository.findById(id);
    if (!current) throw new AppError(404, 'Vehicle not found');

    if (payload.registrationPlate && payload.registrationPlate !== current.registrationPlate) {
      const clash = await vehicleRepository.findByPlate(payload.registrationPlate);
      if (clash) throw new AppError(409, 'Registration plate must be unique');
    }

    if (['RETIRED', 'UNDER_MAINTENANCE'].includes(payload.status)) {
      const blocking = await bookingRepository.upcomingOrActiveForVehicle(id);
      if (blocking.length) {
        throw new AppError(
          409,
          'Cannot retire or send to maintenance while the vehicle has active or upcoming bookings'
        );
      }
    }

    const data = {};
    const fields = [
      'make', 'model', 'year', 'color', 'registrationPlate', 'category',
      'transmission', 'fuelType', 'seatingCapacity', 'dailyRate',
      'mileageAllowanceKm', 'excessMileageRate', 'status', 'imageUrl',
      'odometer', 'locationId',
    ];
    for (const field of fields) {
      if (payload[field] !== undefined) data[field] = payload[field];
    }
    if (payload.features) data.features = JSON.stringify(payload.features);
    if (payload.note) await vehicleRepository.addMaintenance(id, payload.note);

    const vehicle = await vehicleRepository.update(id, data);
    await auditRepository.create({
      actorId,
      action: 'VEHICLE_UPDATED',
      entity: 'Vehicle',
      entityId: id,
      details: { status: vehicle.status },
    });
    return decorate(vehicle);
  }
}

module.exports = new FleetService();
