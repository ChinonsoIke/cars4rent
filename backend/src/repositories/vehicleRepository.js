const prisma = require('../config/prisma');

class VehicleRepository {
  findById(id) {
    return prisma.vehicle.findUnique({
      where: { id },
      include: { location: true, maintenance: { orderBy: { createdAt: 'desc' } } },
    });
  }

  findByPlate(registrationPlate) {
    return prisma.vehicle.findUnique({ where: { registrationPlate } });
  }

  list(where = {}) {
    return prisma.vehicle.findMany({
      where,
      include: { location: true },
      orderBy: [{ category: 'asc' }, { dailyRate: 'asc' }],
    });
  }

  create(data) {
    return prisma.vehicle.create({ data, include: { location: true } });
  }

  update(id, data) {
    return prisma.vehicle.update({ where: { id }, data, include: { location: true } });
  }

  addMaintenance(vehicleId, note) {
    return prisma.maintenanceNote.create({ data: { vehicleId, note } });
  }
}

module.exports = new VehicleRepository();
