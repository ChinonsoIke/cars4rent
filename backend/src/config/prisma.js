const { createPrismaClient } = require('./database');

const prisma = createPrismaClient();

module.exports = prisma;
module.exports.createPrismaClient = createPrismaClient;
