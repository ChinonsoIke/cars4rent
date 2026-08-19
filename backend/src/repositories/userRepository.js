const prisma = require('../config/prisma');

class UserRepository {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  findById(id) {
    return prisma.user.findUnique({ where: { id } });
  }

  findByLicence(driversLicenceNumber) {
    return prisma.user.findUnique({ where: { driversLicenceNumber } });
  }

  create(data) {
    return prisma.user.create({ data });
  }

  update(id, data) {
    return prisma.user.update({ where: { id }, data });
  }

  list(role) {
    return prisma.user.findMany({
      where: role ? { role } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }
}

module.exports = new UserRepository();
