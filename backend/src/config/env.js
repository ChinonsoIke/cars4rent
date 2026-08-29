const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { resolveDbProvider } = require('./database');

module.exports = {
  port: Number(process.env.PORT) || 4000,
  env: process.env.NODE_ENV || 'development',
  dbProvider: resolveDbProvider(),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  taxRate: Number(process.env.TAX_RATE) || 0.1,
  paymentTimeoutMinutes: Number(process.env.PAYMENT_TIMEOUT_MINUTES) || 15,
  skipEmailVerify: process.env.SKIP_EMAIL_VERIFY === 'true',
  seedDatabase: ['true', '1', 'yes', 'reset'].includes(
    String(process.env.SEED_DATABASE || '').toLowerCase()
  ),
  seedReset: String(process.env.SEED_DATABASE || '').toLowerCase() === 'reset',
};
