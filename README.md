# Zoovyn Finance Dashboard — Backend API

A production-quality REST API for a **finance dashboard system** featuring JWT authentication, role-based access control (RBAC), financial records management, and aggregated analytics.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| Framework | Express.js |
| Database | PostgreSQL (Neon Cloud, via Prisma ORM) |
| Authentication | JWT (jsonwebtoken) |
| Validation | Zod |
| Password Hashing | bcryptjs |
| API Docs | Swagger / OpenAPI 3.0 |
| Rate Limiting | express-rate-limit |

---

## Project Structure

```
src/
├── config/          # Environment config
├── lib/             # Prisma singleton client
├── middleware/       # auth, rbac, validate, errorHandler
├── modules/
│   ├── auth/        # Register, login, profile
│   ├── users/       # User management (Admin only)
│   ├── records/     # Financial records CRUD
│   └── dashboard/   # Analytics summary endpoints
├── types/           # Shared TypeScript types
├── utils/           # Response helpers
└── app.ts           # Express app entry
prisma/
├── schema.prisma    # Data models
└── seed.ts          # Demo data seeder
```

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment

```bash
cp .env.example .env
```

The `.env` file is already pre-filled for local development. No changes needed.

### 3. Configure your database

Open `.env` and set your `DATABASE_URL` to a PostgreSQL connection string (e.g., Neon, Supabase, Railway, or local Postgres):

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
```

Then push the schema to your database:

```bash
npx prisma db push
```

### 4. Seed the database

```bash
npm run seed
```

This creates **3 demo users** and **24 sample financial records**.

### 5. Start the development server

```bash
npm run dev
```

Server runs at: **http://localhost:3000**

---

## API Documentation

Interactive Swagger UI is available at:

```
http://localhost:3000/api/docs
```

---

## Demo Credentials

| Role    | Email                   | Password       |
|---------|-------------------------|----------------|
| Admin   | admin@zoovyn.com        | Password@123   |
| Analyst | analyst@zoovyn.com      | Password@123   |
| Viewer  | viewer@zoovyn.com       | Password@123   |

---

## API Reference

### Auth

| Method | Endpoint             | Auth | Description |
|--------|----------------------|------|-------------|
| POST   | `/api/auth/register` | No   | Register a new user |
| POST   | `/api/auth/login`    | No   | Login and receive JWT |
| GET    | `/api/auth/me`       | Yes  | Get current user profile |

### Users (Admin only)

| Method | Endpoint          | Description |
|--------|-------------------|-------------|
| GET    | `/api/users`      | List all users (filterable by role/status) |
| GET    | `/api/users/:id`  | Get user by ID |
| PATCH  | `/api/users/:id`  | Update name, role, or status |
| DELETE | `/api/users/:id`  | Soft-deactivate user |

### Financial Records

| Method | Endpoint            | Roles Allowed | Description |
|--------|---------------------|---------------|-------------|
| GET    | `/api/records`      | All           | List records with filters & pagination |
| GET    | `/api/records/:id`  | All           | Get single record |
| POST   | `/api/records`      | Admin only    | Create a record |
| PATCH  | `/api/records/:id`  | Admin only    | Partially update a record |
| DELETE | `/api/records/:id`  | Admin only    | Soft-delete a record |

**Query filters** for `GET /api/records`:
- `type` — `INCOME` or `EXPENSE`
- `category` — exact category name
- `startDate` / `endDate` — ISO 8601 datetime range
- `search` — fuzzy search in description and category
- `page` / `limit` — pagination (default: 1 / 20)
- `sortBy` — `date` | `amount` | `createdAt` (default: `date`)
- `sortOrder` — `asc` | `desc` (default: `desc`)

### Dashboard Analytics

| Method | Endpoint                      | Roles Allowed     | Description |
|--------|-------------------------------|-------------------|-------------|
| GET    | `/api/dashboard/summary`      | Analyst + Admin   | Total income, expense, net balance |
| GET    | `/api/dashboard/by-category`  | Analyst + Admin   | Category-wise breakdown |
| GET    | `/api/dashboard/trends`       | Analyst + Admin   | Monthly income vs expense trends |
| GET    | `/api/dashboard/recent`       | All               | Recent financial activity |

---

## Role-Based Access Control (RBAC)

| Action | Viewer | Analyst | Admin |
|--------|:------:|:-------:|:-----:|
| View financial records | ✅ | ✅ | ✅ |
| View recent activity | ✅ | ✅ | ✅ |
| View dashboard summary | ❌ | ✅ | ✅ |
| View category breakdown | ❌ | ✅ | ✅ |
| View monthly trends | ❌ | ✅ | ✅ |
| Create / update / delete records | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

RBAC is enforced using a **middleware factory** (`requireRoles(...roles)`) applied per route — not hardcoded in controllers.

---

## Rate Limiting

All API routes are protected by `express-rate-limit`:

| Limiter | Applied To | Limit |
|---|---|---|
| `generalLimiter` | All routes (`/api/*`) | 100 req / 15 min per IP |
| `authLimiter` | `POST /api/auth/register` and `POST /api/auth/login` | 10 req / 15 min per IP |

The stricter `authLimiter` on auth write endpoints defends against brute-force login attacks.
Rate limit info is returned in standard `RateLimit-*` response headers.
The `/health` endpoint is excluded from all limiters.

---

## Error Handling

All errors return a consistent JSON envelope:

```json
{
  "success": false,
  "message": "Descriptive error message.",
  "errors": [
    { "field": "email", "message": "Invalid email address" }
  ]
}
```

| Scenario | HTTP Code |
|----------|-----------|
| Validation failure (Zod) | 422 |
| Unauthorized (no/invalid token) | 401 |
| Forbidden (wrong role) | 403 |
| Resource not found | 404 |
| Duplicate unique field | 409 |
| Server error | 500 |

---

## Data Models

### User

```
id        String   (cuid)
name      String
email     String   (unique)
password  String   (bcrypt hashed)
role      VIEWER | ANALYST | ADMIN
status    ACTIVE | INACTIVE
createdAt DateTime
updatedAt DateTime
```

### FinancialRecord

```
id          String   (cuid)
amount      Float    (must be positive)
type        INCOME | EXPENSE
category    String
date        DateTime
description String?
isDeleted   Boolean  (soft delete flag)
createdById String   (FK → User)
createdAt   DateTime
updatedAt   DateTime
```

---

## Design Decisions & Assumptions

1. **PostgreSQL (Neon Cloud)** is used as the database. It is a production-grade relational database. The schema is managed via Prisma ORM, making it trivial to switch to any other PostgreSQL provider (Supabase, Railway, local Postgres) by updating only the `DATABASE_URL` in `.env`.

2. **Soft delete** is used for both users and records — nothing is physically removed. Deleted records are filtered out in all queries automatically.

3. **Admin self-protection** — admins cannot demote their own role or deactivate their own account, preventing accidental lockout.

4. **Password policy** — minimum 8 chars, requires uppercase, number, and special character.

5. **Pagination** is applied to all list endpoints. Default page size is 20.

6. **Analyst role** can read all records and access analytics but cannot mutate data. This aligns with typical read-heavy analyst workflows.

7. **No refresh token** — single JWT with 7-day expiry for simplicity. In production this would use rotating refresh tokens.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |
| `npm test` | Run all integration tests |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run seed` | Seed database with demo data |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:generate` | Regenerate Prisma client |
| `npm run db:reset` | Reset DB and re-run migrations |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |

---

## Testing

The project includes **61 integration tests** across 4 test suites using **Jest** + **Supertest**.
Tests run against an **isolated in-memory SQLite database** — your cloud/dev database is never touched or polluted.

```bash
# Run all tests
npm test

# Run with coverage report
npm run test:coverage
```

| Suite | Tests | What's covered |
|---|---|---|
| `auth.test.ts` | 13 | Register, login, /me, validation, 401/409/422 |
| `rbac.test.ts` | 18 | All role/route permission combos |
| `records.test.ts` | 18 | Full CRUD, filters, pagination, soft-delete |
| `dashboard.test.ts` | 12 | Summary math, category shape, trends, recent |

---

## Quicktest with curl

```bash
# Login as admin
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@zoovyn.com","password":"Password@123"}' \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# Get dashboard summary
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/dashboard/summary

# Create a record
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":5000,"type":"INCOME","category":"Bonus","date":"2024-04-01T00:00:00.000Z","description":"Q1 performance bonus"}'
```
