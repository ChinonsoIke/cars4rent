const prisma = require('../config/prisma');

class LocationRepository {
  findAll() {
    return prisma.rentalLocation.findMany({ orderBy: { name: 'asc' } });
  }

  findById(id) {
    return prisma.rentalLocation.findUnique({ where: { id } });
  }
}

module.exports = new LocationRepository();
