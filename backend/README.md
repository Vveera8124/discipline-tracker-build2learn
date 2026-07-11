# Discipline Tracker — Backend

Express + `better-sqlite3` API for the discipline tracker MVP. Three fixed
domains (**Body**, **Mind**, **Spiritual**), each with subcategories, under
which a user defines their own habits, does a daily check-in, and sees
streaks + a weekly balance across the three domains.

## Setup

```bash
cd backend
npm install
cp .env.example .env    # then set a real JWT_SECRET
npm run migrate
npm start
```

Server runs on `http://localhost:3000`.

### Environment

| Var          | Required | Notes                                                                 |
|--------------|----------|------------------------------------------------------------------------|
| `JWT_SECRET` | Yes (prod) | Signs auth tokens. If unset, a random dev-only secret is generated at boot (logged as a warning) and all tokens are invalidated on restart. |

### Demo data

```bash
npm run migrate
npm run seed
```

`db/seed.js` seeds two demo users, each with 6 habits (2 per domain) and 14
days of check-in history, then prints their credentials. Safe to re-run —
it deletes and recreates the demo users each time.

| User | Email | Password | Pattern |
|------|-------|----------|---------|
| Disciplined | `disciplined@example.com` | `password123` | Checks in almost every day for 14 days — 14-day streaks on 5 of 6 habits, one realistic single miss (10 days ago, "Sleep 7+ hours") giving that habit a 10-day streak. Weekly balance: 100% in all 3 domains. |
| Inconsistent | `casual@example.com` | `password123` | Sparse, staggered check-ins (~1-in-3 days per habit) — streaks stay at 0-1, nothing chains. Weekly balance: 29-36% per domain. |

`.env` is loaded automatically via Node's `--env-file-if-exists` (see `npm start` in `package.json`) — no `dotenv` dependency needed.

## Architecture

- `db/database.js` — single `better-sqlite3` connection (WAL mode, foreign keys on), pointed at `backend/data/discipline.db`. Every model imports this same instance.
- `db/migrate.js` — hand-rolled migration runner. Applies `db/migrations/*.sql` in filename order, tracks applied files in a `_migrations` table. No down-migrations. Runs automatically on server boot (`db/init.js`) and via `npm run migrate`.
- `models/base.js` — generic `ModelClient` query builder, one instance per table (`find`, `findOne`, `findById`, `create`, `update`, `updateById`, `delete`, `deleteById`, `count`). All values are parameterized. `find`/`count` support equality (`{ field: value }`) and range filters (`{ field: { gte, lte } }`) — no joins, no `OR`, no `IN`.
- `models/client.js` — registers one `ModelClient` per table; import from here, not `base.js` directly.
- `middleware/auth.js` — `requireAuth`, verifies the JWT, checks it against the `revoked_tokens` denylist, attaches `req.userId`.
- `routes/` — `auth.js`, `domains.js`, `habits.js`, `balance.js`, mounted in `index.js`.
- `utils/dates.js`, `utils/streak.js` — date helpers and streak computation.

### Database conventions (hard rule)

Every schema change requires **both**:
1. A new numbered SQL file in `db/migrations/` (next sequential prefix, one concern per file, never edit an already-applied migration).
2. Registering the table as a `ModelClient` in `models/client.js`.

No raw SQL in routes/controllers — everything goes through the `ModelClient` API.

### Schema overview

```
users            id, name, email (unique), password_hash, created_at
revoked_tokens   id, jti (unique), expires_at
domains          id, key (unique: body|mind|spiritual), name, created_at   -- seeded, fixed
subcategories    id, domain_id -> domains, key, name, created_at            -- seeded per domain
user_habits      id, user_id -> users, domain_id -> domains,
                 subcategory_id -> subcategories (nullable),
                 name, is_active, created_at
checkins         id, user_habit_id -> user_habits, user_id -> users,
                 domain_id -> domains (denormalized from the habit),
                 date ('YYYY-MM-DD'), created_at
                 UNIQUE(user_habit_id, date)
```

`checkins.domain_id` is deliberately denormalized (copied from the habit at
check-in time) so weekly-balance queries stay single-table — `ModelClient`
has no join support. A checkin row's mere existence means "completed"; there
is no boolean column. `UNIQUE(user_habit_id, date)` makes check-in writes
idempotent and prevents double-completion for the same day.

The `habits` / `habit_logs` tables from the original `001_initial.sql` are
unused legacy tables, kept only because already-applied migrations aren't
edited. They are not registered in `models/client.js` — do not use them.

### Streaks and weekly balance

- **Streaks are computed on read**, not stored as a counter. For a given
  habit, its checkin dates are pulled and walked backward day-by-day from
  today (or yesterday, so a streak isn't lost mid-day) counting consecutive
  days. No write-time bookkeeping to keep in sync.
- **Weekly balance** uses a 7-day window (not Monday-aligned) — by default
  today back 6 days, or any 7-day window via `?start=` (see API reference).
  Per domain:
  `balance_pct = min(100, round(checkins_in_window / (active_habits * 7) * 100))`.
  A domain with zero active habits reports `balance_pct: null` and is
  excluded from the overall average.
- **Day-wise and date-range filters**: `GET /habits/today` accepts a
  `?date=` override for any single day, and `GET /habits/:id/checkins`
  accepts `?from=`/`?to=` for an arbitrary range over one habit's history.

## Auth model

JWT-based, **stateless with a revocation denylist**:

- `POST /auth/login` / `/register` issues a signed JWT (`sub` = user id,
  `jti` = random UUID, 7-day expiry).
- Every authenticated request sends `Authorization: Bearer <token>`.
- `requireAuth` middleware verifies the signature/expiry, then checks the
  token's `jti` against the `revoked_tokens` table.
- `POST /auth/logout` inserts the current token's `jti` into
  `revoked_tokens` — this makes logout an immediate, real invalidation
  despite JWTs normally being stateless.
- All habit/check-in/balance routes derive the acting user from the
  verified token (`req.userId`) — never from a client-supplied id. Ownership
  is checked on every habit read/write; a habit owned by someone else
  returns `404` (not `403`, to avoid confirming the id exists).

## API reference

All request/response bodies are JSON. All routes except `/auth/register`
and `/auth/login` require `Authorization: Bearer <token>`.

### Auth

#### `POST /auth/register`
```json
// request
{ "name": "Ada Lovelace", "email": "ada@example.com", "password": "at-least-8-chars" }
```
```json
// 201 response
{ "token": "<jwt>", "user": { "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" } }
```
`400` if fields missing or password < 8 chars. `409` if email already registered.

#### `POST /auth/login`
```json
// request
{ "email": "ada@example.com", "password": "at-least-8-chars" }
```
```json
// 200 response — same shape as register
{ "token": "<jwt>", "user": { "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" } }
```
`401` on bad credentials (same message for wrong email vs. wrong password).

#### `POST /auth/logout`
No body. `204` on success — the current token is revoked and can no longer
be used. `401` if the token is missing/invalid/already revoked.

### Domains

#### `GET /domains`
Returns all 3 domains with their nested subcategories.
```json
[
  {
    "id": 1, "key": "body", "name": "Body", "created_at": "...",
    "subcategories": [
      { "id": 1, "domain_id": 1, "key": "movement", "name": "Movement", "created_at": "..." },
      { "id": 2, "domain_id": 1, "key": "sleep", "name": "Sleep", "created_at": "..." },
      { "id": 3, "domain_id": 1, "key": "nutrition", "name": "Nutrition", "created_at": "..." }
    ]
  }
  // ...mind, spiritual
]
```

### Habits

#### `GET /habits`
Lists the caller's own habits (all, including inactive), newest first.

#### `GET /habits/today`
The fast check-in list: caller's **active** habits plus a `checked_in`
boolean for today. This is the single call a client needs to render the
daily check-in screen.

Day-wise filter: pass `?date=YYYY-MM-DD` to get the same shape for any
single day instead of today (e.g. to review a past day). `400` if `date` is
present and not a valid `YYYY-MM-DD` string.
```json
[
  { "id": 1, "user_id": 1, "domain_id": 1, "subcategory_id": 1, "name": "Morning walk", "is_active": 1, "created_at": "...", "checked_in": true },
  { "id": 4, "user_id": 1, "domain_id": 3, "subcategory_id": 7, "name": "Meditate", "is_active": 1, "created_at": "...", "checked_in": false }
]
```

#### `POST /habits`
```json
// request
{ "name": "Morning walk", "domain_id": 1, "subcategory_id": 1 }
```
`subcategory_id` is optional but if given must belong to `domain_id`. `201`
with the created habit. `400` if `name`/`domain_id` missing or invalid, or
`subcategory_id` doesn't belong to `domain_id`.

#### `PATCH /habits/:id`
Partial update — any of `name`, `domain_id`, `subcategory_id`, `is_active`.
Only the owning user can update. `404` if not found or not owned. `400` on
invalid domain/subcategory combination.

#### `DELETE /habits/:id`
`204` on success (cascades to that habit's checkins). `404` if not found or
not owned.

### Check-ins

#### `POST /habits/:id/checkins`
Marks the habit done for a date (defaults to today, `UTC` `YYYY-MM-DD`).
Optional body: `{ "date": "2026-07-10" }` (e.g. for backfilling yesterday).
Idempotent: calling it again for the same habit+date returns the existing
row with `200` instead of creating a duplicate (`201` on first creation).
`404` if the habit isn't found or isn't owned by the caller.

#### `GET /habits/:id/checkins`
Date-range filter over a single habit's check-in history:
`?from=YYYY-MM-DD&to=YYYY-MM-DD`, either or both optional (omit both for the
full history). Returns raw checkin rows, newest first. `400` on an invalid
`from`/`to`. `404` if the habit isn't found or isn't owned by the caller.

#### `GET /habits/:id/streak`
```json
{ "habit_id": 1, "streak": 4 }
```
Consecutive-day count ending today or yesterday (see streak logic above).
`404` if not found or not owned.

### Balance

#### `GET /balance/weekly`
Weekly filter: defaults to the rolling 7-day window ending today. Pass
`?start=YYYY-MM-DD` to view the 7-day window beginning on any date instead
(e.g. to look at a previous week). `400` if `start` is present and not a
valid `YYYY-MM-DD` string.
```json
{
  "window": { "start": "2026-07-05", "end": "2026-07-11", "days": 7 },
  "domains": [
    { "domain_id": 1, "key": "body", "name": "Body", "active_habits": 1, "balance_pct": 14 },
    { "domain_id": 2, "key": "mind", "name": "Mind", "active_habits": 1, "balance_pct": 14 },
    { "domain_id": 3, "key": "spiritual", "name": "Spiritual", "active_habits": 2, "balance_pct": 7 }
  ],
  "overall_balance_pct": 12
}
```
`balance_pct` is `null` for a domain with no active habits (excluded from
`overall_balance_pct`).

## End-to-end flow example

```bash
BASE=http://localhost:3000

# 1. Register (or log in if the account already exists)
TOKEN=$(curl -s -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","password":"password123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# 2. Browse domains/subcategories to build the "add habit" UI
curl -s $BASE/domains -H "Authorization: Bearer $TOKEN"

# 3. Create a habit in each domain
curl -s -X POST $BASE/habits -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Morning walk","domain_id":1,"subcategory_id":1}'

# 4. Fetch today's check-in list (the fast daily screen)
curl -s $BASE/habits/today -H "Authorization: Bearer $TOKEN"

# 5. Check in a habit (single call, <30s interaction)
curl -s -X POST $BASE/habits/1/checkins -H "Authorization: Bearer $TOKEN"

# 6. Check the streak
curl -s $BASE/habits/1/streak -H "Authorization: Bearer $TOKEN"

# 7. Check weekly balance across domains
curl -s $BASE/balance/weekly -H "Authorization: Bearer $TOKEN"

# 8. Log out (revokes the token immediately)
curl -s -X POST $BASE/auth/logout -H "Authorization: Bearer $TOKEN"
```

## Known gaps / deferred

- No automated test suite (`npm test` is a stub).
- No habit edit history, notifications, or social features.
- Habits are daily-only — no configurable cadence/target.
- `revoked_tokens` grows unbounded (no cleanup job for expired entries).
- The legacy `habits` / `habit_logs` tables from `001_initial.sql` are dead and unused.
