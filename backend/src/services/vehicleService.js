const vehicleRepository = require('../repositories/vehicleRepository');
const locationRepository = require('../repositories/locationRepository');
const bookingRepository = require('../repositories/bookingRepository');
const { AppError } = require('../utils/errors');
const { parseJson, daysBetween } = require('../utils/helpers');
const env = require('../config/env');

function decorate(vehicle, pickupAt, returnAt) {
  const days = pickupAt && returnAt ? daysBetween(pickupAt, returnAt) : 1;
  const base = vehicle.dailyRate * days;
  const tax = +(base * env.taxRate).toFixed(2);
  return {
    ...vehicle,
    features: parseJson(vehicle.features, []),
    estimatedDays: days,
    estimatedBase: +base.toFixed(2),
    estimatedTax: tax,
    estimatedTotal: +(base + tax).toFixed(2),
  };
}

class VehicleService {
  async search(query) {
    const pickupAt = query.pickupAt ? new Date(query.pickupAt) : null;
    const returnAt = query.returnAt ? new Date(query.returnAt) : null;
    const vehicles = await vehicleRepository.list({
      status: { notIn: ['RETIRED'] },
      ...(query.locationId ? { locationId: query.locationId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.transmission ? { transmission: query.transmission } : {}),
      ...(query.minPrice || query.maxPrice
        ? {
            dailyRate: {
              ...(query.minPrice ? { gte: Number(query.minPrice) } : {}),
              ...(query.maxPrice ? { lte: Number(query.maxPrice) } : {}),
            },
          }
        : {}),
    });

    const available = [];
    for (const vehicle of vehicles) {
      if (['UNDER_MAINTENANCE', 'RETIRED'].includes(vehicle.status)) continue;
      if (pickupAt && returnAt) {
        const clashes = await bookingRepository.overlapping({
          vehicleId: vehicle.id,
          pickupAt,
          returnAt,
        });
        if (clashes.length) continue;
      } else if (vehicle.status !== 'AVAILABLE' && vehicle.status !== 'RESERVED') {
        continue;
      }
      available.push(decorate(vehicle, pickupAt, returnAt));
    }

    if (query.sort === 'price') available.sort((a, b) => a.dailyRate - b.dailyRate);
    if (query.sort === 'category') available.sort((a, b) => a.category.localeCompare(b.category));
    return available;
  }

  async getById(id, query = {}) {
    const vehicle = await vehicleRepository.findById(id);
    if (!vehicle || vehicle.status === 'RETIRED') {
      throw new AppError(404, 'Vehicle not found');
    }
    return decorate(vehicle, query.pickupAt, query.returnAt);
  }

  locations() {
    return locationRepository.findAll();
  }
}

module.exports = new VehicleService();
