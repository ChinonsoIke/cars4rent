# Cars4Rent

Vehicle rental management system for **CS425 Software Engineering**. Customers search, book, and pay online. Staff run checkout/return. Fleet managers maintain the catalogue. Managers read utilisation and revenue.

Stack: **Node.js / Express** API, **React** (Vite) client, **Prisma + SQLite or PostgreSQL**, **JWT + bcrypt** auth with role-based access.

## Architecture

| Rubric layer | Where it lives |
|---|---|
| Controller | `backend/src/controllers` — HTTP only |
| Service | `backend/src/services` — booking rules, pricing, checkout, fleet, reports |
| Repository | `backend/src/repositories` — Prisma data access |
| Entities / DB | `backend/prisma/schema.prisma` (SQLite) and `backend/prisma/postgresql/schema.prisma` (PostgreSQL) — users, locations, vehicles, bookings, agreements, payments, invoices |

Docs used for analysis (Vision, SRS, collaboration/VOPC) are in [`docs/`](docs/).

## Run locally

```bash
cd backend
cp .env.example .env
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

SQLite is the default. To use PostgreSQL instead, start the database and point the API at it:

```bash
docker compose up -d postgres
```

In `backend/.env`:

```
DB_PROVIDER=postgresql
DATABASE_URL="postgresql://cars4rent:cars4rent@localhost:5432/cars4rent"
```

Then migrate and start as usual (`npm run prisma:migrate` / `npm run prisma:seed` / `npm run dev`). `DB_PROVIDER` is read at process start, so restart the API after changing it.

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

## Security

- JWT signed on the server; password hashes use bcrypt
- Role checks on API routes
- Payment adapter never persists PAN
- Secrets come from environment variables (`.env`), not source

## Cloud

https://cars4rent.onrender.com/
