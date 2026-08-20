# Cars4Rent

Vehicle rental management system for **CS425 Software Engineering**. Customers search, book, and pay online. Staff run checkout/return. Fleet managers maintain the catalogue. Managers read utilisation and revenue.

Stack: **Node.js / Express** API, **React** (Vite) client, **Prisma + SQLite**, **JWT + bcrypt** auth with role-based access.

## Architecture (rubric mapping)

| Rubric layer | Where it lives |
|---|---|
| Controller | `backend/src/controllers` — HTTP only |
| Service | `backend/src/services` — booking rules, pricing, checkout, fleet, reports |
| Repository | `backend/src/repositories` — Prisma data access |
| Entities / DB | `backend/prisma/schema.prisma` — users, locations, vehicles, bookings, agreements, payments, invoices |

Docs used for analysis (Vision, SRS, collaboration/VOPC) are in [`docs/`](docs/).

## Run locally

```bash
cd backend
cp .env.example .env   # already present for demo
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). API: [http://localhost:4000/api/health](http://localhost:4000/api/health).

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | customer@cars4rent.com | Customer123! |
| Staff | staff@cars4rent.com | Staff123! |
| Fleet manager | fleet@cars4rent.com | Fleet123! |
| Manager | manager@cars4rent.com | Manager123! |
| Admin | admin@cars4rent.com | Admin123! |

Payment sandbox: `4242 4242 4242 4242` succeeds. `4000 0000 0000 0002` is declined. Card numbers are not stored.

Seeded bookings for the live demo:

- `C4R-20260820-DEMO` — paid Civic, ready for **checkout**
- `C4R-20260818-LIVE` — Explorer currently on rent, ready for **return**

## Use cases implemented

1. Register / login (unique email & licence, bcrypt passwords, lockout after 5 failures)
2. Guest/customer search with dates, branch, category, transmission, price
3. Booking with add-ons, age 21+ (25 luxury/premium), no overlapping dates
4. Payment via gateway adapter; unpaid holds expire after 15 minutes
5. View / cancel bookings (full refund >48h before pickup, 50% within 48h; no edits inside 24h)
6. Staff checkout (licence verification, inspection, agreement) and check-in (excess km, late fee, damage, final invoice)
7. Fleet CRUD, unique plates, cannot retire a car with upcoming bookings
8. Manager reports + CSV export

## Tests

Jest is the Node equivalent of JUnit/Mockito: service tests mock repositories.

```bash
cd backend
npm test
```

Covers pricing, lockout, overlap prevention, underage rejection, 24h modify rule, retire rule, and licence-gated checkout.

## Security extra credit

- JWT signed on the server; password hashes use bcrypt
- Role checks on API routes (hiding UI is not enough)
- Payment adapter never persists PAN
- Secrets come from environment variables (`.env`), not source

## One process (frontend + backend together)

The React app calls `/api`, so it does not need a separate frontend host. Build the client, then start Express: it serves `frontend/dist` and the API on the **same port**.

```bash
npm run install:all
npm run start:local
```

Open [http://localhost:4000](http://localhost:4000). Day-to-day work can still use two terminals (`dev:api` + `dev:web`) as above.

## Cloud extra credit

Deploy the **repo root** as a single Node web service (Render, Railway, Fly). Example Render settings:

- **Build:** `npm run install:all && npm run build`
- **Start:** `npm start`
- **Env vars:** `NODE_ENV=production`, `NPM_CONFIG_PRODUCTION=false` (so Vite is installed during build), `PORT` (the host usually sets this), `JWT_SECRET`, `SKIP_EMAIL_VERIFY=true`, `SEED_DATABASE=true`, `DATABASE_URL`, `CORS_ORIGIN=https://your-app.onrender.com`

`SEED_DATABASE=true` loads demo accounts if the database is empty. Use `SEED_DATABASE=reset` only when you want to wipe and reseed on every start. You can still run `cd backend && npm run prisma:seed` locally.

SQLite (`file:./dev.db`) is fine for a class demo on a host with a persistent disk. On ephemeral free tiers the file is wiped on each deploy; use Postgres for a durable extra-credit deploy (change `provider` in `prisma/schema.prisma` to `postgresql` and set `DATABASE_URL` to the hosted database). Never put `JWT_SECRET` in git.
