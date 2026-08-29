const { createApp } = require('./app');
const env = require('./config/env');
const bookingService = require('./services/bookingService');

const app = createApp();

setInterval(() => {
  bookingService.expirePending().catch((err) => console.error('expire job', err));
}, 60 * 1000);

async function start() {
  if (env.seedDatabase) {
    const { seed } = require('../prisma/seed');
    await seed({ reset: env.seedReset });
  }

  app.listen(env.port, () => {
    console.log(`Cars4Rent listening on http://localhost:${env.port} (db: ${env.dbProvider})`);
  });
}

start().catch((err) => {
  console.error('Failed to start', err);
  process.exit(1);
});
