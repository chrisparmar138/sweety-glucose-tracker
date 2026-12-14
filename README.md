# Sweety – Blood Glucose Tracker

A full-stack web application where diabetes patients record up to four blood glucose readings per day (Morning fasting, After breakfast, After lunch, After dinner), view their history, and generate daily, month-to-date and previous-monthly reports.

![Dashboard](screenshots/dashboard.png)

## Screenshots

| Login | Register |
|---|---|
| ![Login](screenshots/login.png) | ![Register](screenshots/register.png) |

| Dashboard | Add reading |
|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Add reading](screenshots/add-reading.png) |

| My readings | Reports |
|---|---|
| ![Readings](screenshots/readings.png) | ![Reports](screenshots/reports.png) |

| Validation error |
|---|
| ![Validation error](screenshots/validation-error.png) |

## Features

- Registration, login, logout, and sessions that survive page refresh (JWT in an httpOnly cookie)
- Protected routes; every user only ever sees their own readings
- Full CRUD for glucose readings with a confirmation dialog before deletion
- Filter readings by date, sort newest/oldest first, paginate results
- Dashboard with latest / average / highest / lowest stats, today's 4 slots (`3/4`), and a Recharts trend line
- Three reports (daily, month-to-date, previous monthly) using PostgreSQL `MAX/MIN/AVG/COUNT`
- Validation on **both** frontend and backend, plus database constraints as the last line of defence
- Toast notifications, inline validation errors, loading and empty states, responsive mobile navigation

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Tailwind CSS, Lucide icons, Recharts |
| Backend | Node.js, Express, bcrypt, JWT (httpOnly cookie), Helmet, CORS |
| Database | PostgreSQL 16, node-postgres (`pg`), parameterized queries |
| Testing | Vitest + Supertest (backend), Vitest + React Testing Library (frontend) |
| DevOps | Docker Compose (PostgreSQL + optional full app stack), environment variables |

## Architecture overview

```
Browser (React SPA)
  │  Axios (withCredentials) → /api/*  (Vite proxy in dev)
  ▼
Express API ── auth middleware (verifies JWT cookie) ──► controllers ──► pg Pool ──► PostgreSQL
  │  validators run before controllers for reading payloads
  └─ reports use SQL aggregates scoped by user_id from the token (never from the client)
```

- The user id is **always** taken from the verified JWT, never from request bodies.
- All SQL uses `$1, $2…` placeholders (no string interpolation), preventing SQL injection.
- Errors return a consistent JSON shape: `{ message, errors? }`.

## Folder structure

```
sweety-glucose-tracker/
├── client/                      # React frontend (Vite)
│   ├── src/
│   │   ├── components/          # ProtectedRoute, modals, tables, toast
│   │   ├── pages/               # Login, Register, Dashboard, Readings, Reports
│   │   ├── layouts/             # MainLayout (sidebar)
│   │   ├── context/             # AuthContext
│   │   ├── services/            # api.js (Axios instance + API modules)
│   │   └── utils/               # timeSlots, validation
│   ├── Dockerfile
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── config/db.js         # pg Pool (+ DATE type parser)
│   │   ├── controllers/         # auth / readings / reports
│   │   ├── routes/
│   │   ├── middleware/          # auth (JWT), csrf, error handler
│   │   ├── validators/          # readingValidator
│   │   ├── utils/dateUtils.js   # TIME_SLOTS, month maths, rounding
│   │   ├── app.js / server.js
│   ├── database/                # schema.sql, seed.js
│   ├── tests/                   # Vitest + Supertest suites
│   ├── Dockerfile
│   └── .env.example
├── screenshots/
├── docker-compose.yml
└── README.md
```

## Database schema

Database `sweety_db` (create it, or let Docker Compose create it).

```sql
users(id PK, name NOT NULL, email NOT NULL, password_hash NOT NULL, created_at, updated_at)
  -- case-insensitive uniqueness: UNIQUE INDEX on LOWER(email)

glucose_readings(
  id PK,
  user_id     FK → users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  time_slot   CHECK in the four allowed slots,
  glucose_value INTEGER CHECK 40..600,
  created_at, updated_at,
  UNIQUE(user_id, reading_date, time_slot)   -- one reading per slot per day
)
-- indexes on (user_id, reading_date) for user/date queries
```

One user has many readings; every reading belongs to exactly one user.

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 16 (or Docker — the easiest option, see below)

## Clone the repository

```bash
git clone https://github.com/chrisparmar138/sweety-glucose-tracker.git
cd sweety-glucose-tracker
```

Choose either the full Docker setup or the local setup below. Start each from the repository root.

## Quick start with Docker (full app)

```bash
docker compose --profile app up -d --build
docker compose --profile app exec -T server npm run seed
```

Open http://localhost:5173 and sign in with `demo@sweety.com` and `Demo@1234`. Check the API at http://localhost:5000/api/health.

## Local setup (without Docker for the app)

```bash
# 1. Start PostgreSQL on port 5432. Compose applies the schema on a fresh volume.
# If using a local PostgreSQL instance, create sweety_db and run server/database/schema.sql instead.
docker compose up -d --wait db

# 2. Backend
cd server
cp .env.example .env             # edit JWT_SECRET!
npm install
npm run seed                     # demo user + 20 sample readings (safe to re-run)
npm run dev                      # http://localhost:5000

# 3. Frontend (new terminal at the repository root)
cd client
npm install
npm run dev                      # http://localhost:5173
```

Open http://localhost:5173 and log in with the demo account:

**Demo account:** `demo@sweety.com` / `Demo@1234`

### Environment variables

Server (`server/.env`): `PORT`, `NODE_ENV`, `DATABASE_URL`, `DATABASE_URL_TEST`, `JWT_SECRET`, `CLIENT_URL`.
Client: no variable is needed locally (Vite proxies `/api` to `localhost:5000`); `VITE_API_URL` and `VITE_API_PROXY_TARGET` exist for non-default deployments.

## Automated tests

The backend tests clear the readings and users tables before each test. **Use a dedicated test database** and keep `DATABASE_URL_TEST` separate from `DATABASE_URL`.

Run these commands from the repository root with Node.js and npm installed on the host. They assume the Compose database is running with its default credentials and port. If you use a local PostgreSQL instance, create `sweety_test_db` there and adjust the test connection string.

```bash
# Run once for a fresh Compose database
docker compose exec -T db psql -U postgres -d postgres -c "CREATE DATABASE sweety_test_db;"

cd server
npm install
NODE_ENV=test \
DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/sweety_test_db \
JWT_SECRET=test-secret \
npm test            # 24 tests: auth, readings/validation, reports

cd ../client
npm install
npm test            # 8 tests covering validation, the readings table and dashboard slot selection
```

The suite includes **32 tests** across the backend (24) and frontend (8).

## API documentation

All endpoints return JSON. Auth uses an httpOnly `token` cookie (JWT, 7 days).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | `{name, email, password, confirmPassword}` → 201 |
| POST | `/api/auth/login` | – | `{email, password}` → 200 + cookie |
| POST | `/api/auth/logout` | – | Clears cookie |
| GET | `/api/auth/me` | ✓ | Current user (never includes password hash) |
| POST | `/api/readings` | ✓ | Create reading → 201 |
| GET | `/api/readings?page=1&limit=20&date=2026-10-15&sort=desc` | ✓ | List (paginated, newest first by default) |
| GET | `/api/readings/:id` | ✓ | One reading (404 if not yours) |
| PUT | `/api/readings/:id` | ✓ | Update reading |
| DELETE | `/api/readings/:id` | ✓ | Delete reading |
| GET | `/api/reports/daily?date=2026-10-15` | ✓ | That day's stats + readings |
| GET | `/api/reports/month-to-date?date=2026-10-15` | ✓ | 1st of month → selected date |
| GET | `/api/reports/monthly?date=2026-10-15` | ✓ | Entire previous calendar month |
| GET | `/api/health` | – | `{status: "ok"}` |

Status codes: 200, 201, 400 (validation), 401 (not logged in), 403 (bad Origin), 404, 409 (duplicate slot / duplicate email), 500.

### Example requests

```bash
# Register
curl -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"Asha Rao","email":"asha@example.com","password":"Pass1234","confirmPassword":"Pass1234"}' \
  http://localhost:5000/api/auth/register

# Add a reading
curl -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"readingDate":"2026-10-15","timeSlot":"After lunch","glucoseValue":140}' \
  http://localhost:5000/api/readings
# → 201 {"reading":{"id":1,"readingDate":"2026-10-15","timeSlot":"After lunch","glucoseValue":140,...}}

# Daily report
curl -b cookies.txt "http://localhost:5000/api/reports/daily?date=2026-10-15"
# → {"highest":150,"lowest":100,"average":127,"totalReadings":3,"readings":[...]}
```

Report responses contain `startDate`, `endDate`, `highest`, `lowest`, `average` (one decimal, `null` when empty) and `totalReadings`.

## Validation rules

| Rule | Error message |
|---|---|
| Glucose value required | "Please enter a glucose value." |
| Whole number 40–600 inclusive (rejects decimals/negatives) | "Value must be between 40 and 600 mg/dL." |
| One reading per time slot per day (app check **and** DB unique constraint) | "You already have an After lunch reading for this date." |
| Max 4 readings per day | "You can add only 4 readings per day." |
| Future dates rejected | "Date cannot be in the future." |
| Time slot must be one of the four allowed | "Please select a valid time slot." |
| Date required and a real calendar date (e.g. 2026-02-30 rejected) | "Date must be a valid date (YYYY-MM-DD)." |

The same rules run on the frontend (instant feedback) and the backend (authoritative), and edits exclude the reading being edited from the duplicate check.

## Assumptions

- All dates are `YYYY-MM-DD` strings compared as calendar dates. "Today" is the **UTC** calendar date on both client and server, so the future-date rule behaves identically everywhere.
- PostgreSQL `DATE` columns are read back as strings (custom pg type parser) so timezone conversion can never shift a reading to the previous day.
- Passwords need ≥ 6 characters (bcrypt work factor 12).
- CSRF protection for cookie auth: `SameSite=Lax` cookies + an Origin check on mutating requests (403 for unexpected origins); non-browser clients without an Origin header are unaffected.
- Reports recompute from the database on every request, so they are always fresh after edits/deletes (no cache invalidation problem).

## Known limitations

- No password-reset flow or email verification (out of scope for this assignment).
- The trend chart shows the latest 20 readings when more than 1 exists; no date-range chart picker.
- Reading list pagination is page-based (Previous/Next), not infinite scroll.
- No doctor role, reminders/queues, or Redis caching (listed as future work by the assignment).

## Notes from the developer

### Technical decisions

- **PostgreSQL over MongoDB** because readings are relational (user → readings) and aggregates (`MAX/MIN/AVG`) map directly to SQL; constraints give a second layer of validation.
- **JWT in an httpOnly cookie** instead of localStorage: the token is inaccessible to JavaScript, which prevents token theft via XSS, and the session survives refresh naturally.
- **Validation in three layers** — frontend for UX, backend validator for API safety, DB constraints (`CHECK`, `UNIQUE`) for data integrity even if a bug bypasses the first two.
- **Reports in SQL, not JavaScript**: `COUNT/MAX/MIN/ROUND(AVG(...),1)` with a `BETWEEN` range expresses month-to-date / previous-month logic in one query per report. Month arithmetic (including January→December and leap-year February) is done in a small tested `dateUtils` module.
- **Two bugs found by actually running the app**: (1) pg converted `DATE` to a JS `Date`, shifting readings back a day in UTC− timezones — fixed with a type parser returning the raw string; (2) bcrypt crashed on Alpine/musl in Docker — the server image now uses `node:20-slim`.

### What could be improved with more time

- Refresh-token rotation and password reset via email.
- Redis caching of reports with invalidation on reading changes; BullMQ daily-reminder job.
- Doctor role with patient assignment and shared reports.
- Chart on the Reports page (date-range trend) and CSV export.
- Rate limiting on auth endpoints and CSRF tokens for non-browser API consumers.

## Bonus features implemented

- ✅ Pagination on `GET /api/readings`
- ✅ Glucose trend chart (Recharts) on the dashboard
- ✅ Docker Compose (database-only by default; full app with `--profile app`)
- ✅ Frontend tests with React Testing Library
- ⏭️ Redis / BullMQ / doctor role — intentionally left as documented future work

## Author

Developed by **Chris Parmar**.
