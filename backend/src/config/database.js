const path = require('path');

const SQLITE_SCHEMA = path.join(__dirname, '../../prisma/schema.prisma');
const POSTGRES_SCHEMA = path.join(__dirname, '../../prisma/postgresql/schema.prisma');

function resolveDbProvider(raw = process.env.DB_PROVIDER) {
  const value = String(raw || 'sqlite').toLowerCase().trim();
  if (value === 'postgres' || value === 'postgresql') return 'postgresql';
  if (value === 'sqlite') return 'sqlite';
  throw new Error(`Invalid DB_PROVIDER "${raw}". Use "sqlite" or "postgresql".`);
}

function prismaSchemaPath(provider = resolveDbProvider()) {
  return provider === 'postgresql' ? POSTGRES_SCHEMA : SQLITE_SCHEMA;
}

function assertDatabaseUrl(provider = resolveDbProvider(), url = process.env.DATABASE_URL) {
  const value = String(url || '').trim();
  if (provider === 'postgresql') {
    if (!value) {
      throw new Error('DB_PROVIDER=postgresql requires DATABASE_URL (e.g. postgresql://user:pass@localhost:5432/cars4rent)');
    }
    if (!/^postgres(ql)?:\/\//i.test(value)) {
      throw new Error('DB_PROVIDER=postgresql requires a postgres DATABASE_URL');
    }
    return;
  }
  if (value && !value.startsWith('file:')) {
    throw new Error('DB_PROVIDER=sqlite requires DATABASE_URL to start with file: (e.g. file:./dev.db)');
  }
}

function loadPrismaClientCtor(provider = resolveDbProvider()) {
  try {
    if (provider === 'postgresql') {
      return require('../../generated/prisma-postgresql').PrismaClient;
    }
    return require('@prisma/client').PrismaClient;
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') {
      throw new Error(`Prisma client for ${provider} is missing. Run npm run prisma:generate in backend.`);
    }
    throw err;
  }
}

function createPrismaClient(provider = resolveDbProvider()) {
  assertDatabaseUrl(provider);
  const PrismaClient = loadPrismaClientCtor(provider);
  return new PrismaClient();
}

module.exports = {
  resolveDbProvider,
  prismaSchemaPath,
  assertDatabaseUrl,
  loadPrismaClientCtor,
  createPrismaClient,
};
