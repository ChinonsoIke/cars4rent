const { createApp } = require('./app');
const env = require('./config/env');
const bookingService = require('./services/bookingService');

const app = createApp();

setInterval(() => {
  bookingService.expirePending().catch((err) => console.error('expire job', err));
}, 60 * 1000);

app.listen(env.port, () => {
  console.log(`Cars4Rent API listening on http://localhost:${env.port}`);
});
