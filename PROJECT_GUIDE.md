# OnTime: The Complete Project Guide

> Personal reference. Not committed. Written 1 December 2026 from the code on `main` (commit `c4904ea`).
> Every claim here was checked against the code. File links are relative to the repo root, so they're clickable in VS Code.

---

## Table of contents

1. [What the project is](#1-what-the-project-is)
2. [Folder map and how to run it](#2-folder-map-and-how-to-run-it)
3. [How one request travels (the most important picture)](#3-how-one-request-travels)
4. [Backend, file by file](#4-backend-file-by-file)
   - 4.1 Entry files · 4.2 Config · 4.3 Middleware · 4.4 Services · 4.5 Routes (full table) · 4.6 Controllers · 4.7 Prisma and the database · 4.8 Tests · 4.9 Docs and other files
5. [Login and roles in depth](#5-login-and-roles-in-depth)
6. [Frontend, file by file](#6-frontend-file-by-file)
7. [The four users: screen → component → API → route → controller → table](#7-the-four-users)
8. [The parcel life cycle (state machine)](#8-the-parcel-life-cycle)
9. [Keywords you might not know (glossary)](#9-keywords-glossary)
10. [Bugs and risks still in the code](#10-bugs-and-risks)
11. [Improvements and how to do them](#11-improvements)
12. [Tests you should add](#12-tests-you-should-add)
13. [Dead code (files nothing uses)](#13-dead-code)
14. [Health check results (1 Dec 2026)](#14-health-check-results)
15. [Pending deploy steps (Render)](#15-pending-deploy-steps)

---

## 1. What the project is

**OnTime** is a courier platform where the customer picks a **delivery time slot** (for example "Tuesday 15:00–18:00") instead of waiting all day.

There are **four kinds of user**:

| User | What they do | Where they land after login |
|---|---|---|
| **Customer** | Books parcels, picks or changes a delivery slot, tracks parcels, opens support tickets | `/customer` |
| **Agency admin** (and **Dispatcher**, a junior version) | Runs one courier agency: confirms parcels, creates delivery slots, adds workers, assigns parcels to workers, answers support tickets, sees reports | `/agency` |
| **Delivery worker** | Sees only the parcels assigned to them, moves them along (picked up → in transit → out for delivery), records "delivered" or "failed" | `/worker` |
| **Platform admin** (OnTime staff) | Creates and deactivates agencies, manages customers, sees every parcel/booking, PIN code coverage, audit log, platform support tickets | `/admin` |

**Tech stack**

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite 8, React Router 7, lucide-react icons, Leaflet maps (react-leaflet) |
| Backend | Node.js + Express 5 (ES modules) |
| Database | PostgreSQL 17 (in Docker locally, Render in production) |
| ORM | Prisma 7 with the `@prisma/adapter-pg` driver adapter |
| Auth | Email + password (bcrypt) **or** Google Sign-In, both ending in our own JWT |
| Maps/geocoding | OpenStreetMap Nominatim (free, no key) |

---

## 2. Folder map and how to run it

```
TimeBased-Delivery/
├── courier-backend/          ← Express API + Prisma
│   ├── prisma/               ← schema.prisma, migrations/, seed.js, seed-demo.js
│   ├── src/
│   │   ├── server.js         ← starts the HTTP server
│   │   ├── app.js            ← builds the Express app (middleware + routes)
│   │   ├── config/           ← database.js (Prisma client)
│   │   ├── middleware/       ← auth, roles, agency roles, rate limit, 404, errors
│   │   ├── routes/           ← URL → middleware → controller wiring
│   │   ├── controllers/      ← the actual logic for each endpoint
│   │   ├── services/         ← small shared helpers (account access, audit log)
│   │   └── generated/        ← Prisma Client code (auto-generated, gitignored)
│   └── tests/delivery.test.js
├── frontend/                 ← React app
│   └── src/
│       ├── main.jsx, App.jsx ← start-up and top-level routes
│       ├── auth/             ← AuthContext (login state), roles, useAuth
│       ├── routes/guards.jsx ← "you must be logged in / be this role"
│       ├── services/         ← api.js (all HTTP calls), session.js, geocoding.js
│       ├── hooks/            ← useApiData, useUrlFilters
│       ├── location/         ← saved "my location" feature for customers
│       ├── pages/            ← one folder per role: customer/, agency/, worker/, platform/
│       ├── components/       ← reusable UI pieces
│       ├── utils/            ← formatting and business wording helpers
│       └── styles/           ← CSS
├── PLAN1/                    ← your planning documents (6 markdown files)
└── AI_integration/           ← README only (AI predictor not built yet)
```

**Run locally**

```bash
# 1. Database
cd courier-backend
cp .env.example .env              # fill POSTGRES_PASSWORD, JWT_SECRET, ADMIN_*, GOOGLE_CLIENT_ID, DATABASE_URL
docker compose up -d              # Postgres on port 5433

# 2. Backend
npm install
npm run prisma:generate           # builds src/generated/prisma-js
npm run db:migrate                # applies prisma/migrations to the DB
node prisma/seed.js               # creates the platform admin from ADMIN_EMAIL/ADMIN_PASSWORD
npm run seed:demo                 # optional demo customer + agency + slots
npm run dev                       # http://localhost:5001

# 3. Frontend
cd ../frontend
npm install
npm run dev                       # http://localhost:5173 (proxies /api to :5001)
```

> ⚠️ Your notes say your **local `.env` `DATABASE_URL` points at the Render production database**. Running seeds or tests with that file touches production. See [§10 bug R1](#10-bugs-and-risks).

---

## 3. How one request travels

This picture explains the whole project. Example: a customer opens "My parcels".

```
BROWSER (React)                                  SERVER (Express)                          DATABASE
───────────────                                  ────────────────                          ────────
ParcelsPage.jsx
  └─ useApiData(() => customerApi.listConsignments())
        └─ services/api.js  request("/consignments")
              • adds header  Authorization: Bearer <JWT from localStorage>
              • fetch("/api/consignments")
                    │
   Vite dev proxy (vite.config.js) forwards /api → http://localhost:5001
                    │
                    ▼
               app.js
                 express.json()           ← turns the JSON body into req.body
                 cors()                   ← allows the frontend's origin
                 app.use("/api", consignmentRoutes)
                    │
               routes/consignment.routes.js
                 GET /consignments → [authenticateToken, authorizeRoles("CUSTOMER"), listCustomerConsignments]
                    │
               middleware/auth.middleware.js
                 • checks "Bearer ..." header
                 • jwt.verify(token, JWT_SECRET) → req.user = { userId, role, agencyId?, agencyRole? }
                 • looks up the user: still active? not deleted?
                 • next()
                    │
               middleware/role.middleware.js
                 • req.user.role is "CUSTOMER"? → next()   else 403
                    │
               controllers/consignment.controller.js  listCustomerConsignments
                 • prisma.consignment.findMany({ where: { customerId: req.user.userId }, include: ... })  ──►  SELECT ... FROM "Consignment" ...
                 • res.status(200).json({ success: true, data: [...] })                                    ◄──  rows
                    │
                    ▼
        api.js parses JSON; if !response.ok it throws ApiError(message, status)
  useApiData sets { data, loading:false, error:"" }
ParcelsPage re-renders the list with <ParcelCard/>
```

**Every** feature follows this pattern:

**Page component → `services/api.js` function → `/api/...` URL → route file → middleware chain → controller → Prisma → PostgreSQL → JSON back → hook state → re-render.**

If anything fails:
- Middleware or controller sends `{ success:false, message }` with a 4xx code, **or**
- the controller calls `next(error)`. That reaches [errorHandler.js](courier-backend/src/middleware/errorHandler.js), which sends 409 for Prisma conflict codes and 500 for everything else.
- On the frontend, `api.js` throws `ApiError`. The page shows `err.message`. A 401 automatically logs the user out.

---

## 4. Backend, file by file

### 4.1 Entry files

| File | What it does |
|---|---|
| [package.json](courier-backend/package.json) | `"type": "module"` means `import/export` syntax. Scripts: `start` (production), `dev` (`node --watch` restarts on file change), `test` (`node --test`, Node's built-in test runner), `prisma:generate`, `db:migrate`, `seed:demo`. |
| [src/server.js](courier-backend/src/server.js) | Loads `.env`, imports the app, calls `app.listen(PORT)`. Also does a **graceful shutdown**: on `SIGINT` (Ctrl+C) or `SIGTERM` (Render stopping the app) it stops taking new requests, then disconnects Prisma. |
| [src/app.js](courier-backend/src/app.js) | Builds the Express app. (1) `express.json({limit:"1mb"})` parses JSON bodies. (2) CORS allows only `FRONTEND_URL` (comma-separated list) plus `localhost:5173/5174`. (3) Mounts every router under `/api/...`. (4) `GET /` returns "Courier Platform API is running". (5) `notFound`, then `errorHandler`, **last**, so they catch whatever no route handled. |

**Why is app.js separate from server.js?** So tests can import `app` without starting a real server (for example with supertest).

### 4.2 Config

| File | What it does |
|---|---|
| [src/config/database.js](courier-backend/src/config/database.js) | Creates **one** `PrismaClient` for the whole app using the `PrismaPg` adapter (Prisma talks to Postgres through the `pg` library). Every controller imports this same `prisma` object. |
| [prisma7.config.ts](courier-backend/prisma7.config.ts) | Prisma 7 CLI config: where the schema and migrations are, the seed command, and the `DATABASE_URL`. (In Prisma 7 the URL moved out of `schema.prisma` into this file.) |
| [docker-compose.yml](courier-backend/docker-compose.yml) | Runs Postgres 17 in Docker, mapped to port **5433** on your machine (5432 inside). Data lives in an external volume `courier_data`. It has a healthcheck that uses `pg_isready`. |
| [.env.example](courier-backend/.env.example) | Template of environment variables: `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_EMAIL/PASSWORD`, `GOOGLE_CLIENT_ID`, `DATABASE_URL`. Production also needs `FRONTEND_URL`. |

### 4.3 Middleware

**What middleware is:** a function `(req, res, next)` that runs **before** the controller. It can:
- reject the request (`return res.status(403).json(...)`), or
- add information to `req` and call `next()` to pass control on.

Express runs them left to right, in the order listed in the route.

| File | Used where | How it works step by step |
|---|---|---|
| [auth.middleware.js](courier-backend/src/middleware/auth.middleware.js) `authenticateToken` | Almost every protected route | 1. Reads `Authorization` header; must start with `Bearer `, else **401**. 2. `jwt.verify(token, JWT_SECRET)`: checks the signature and expiry, else **401** "Invalid or expired token". 3. Puts the payload on `req.user` (`{ userId, role, agencyId?, agencyRole? }`). 4. **Extra DB check**: loads the user; if deleted or deactivated → **401**. A deactivated user is therefore locked out on their very next request, even though their token is valid for a day. 5. `next()`. |
| [role.middleware.js](courier-backend/src/middleware/role.middleware.js) `authorizeRoles(...roles)` | Customer and platform-admin routes | A **function that returns a middleware** (a "factory"). `authorizeRoles("PLATFORM_ADMIN")` builds a middleware that checks `req.user.role` (the **platform** role: `CUSTOMER` or `PLATFORM_ADMIN`). Wrong role → **403**. |
| [agency.middleware.js](courier-backend/src/middleware/agency.middleware.js) `authorizeAgencyRoles(...roles)` | All agency and worker routes | 1. Token must contain `agencyId`, else 403. 2. Loads the `AgencyUser` membership row from the DB (it doesn't trust the token's `agencyRole`). 3. Membership must be active, the **agency** must be active, and the role must be one of the allowed ones. 4. Sets `req.agency = { id, role }`. Controllers then filter every query by `req.agency.id`. That is what keeps agency A from seeing agency B's data (**tenant scoping**). |
| [publicTrackingRateLimit.js](courier-backend/src/middleware/publicTrackingRateLimit.js) | Only `GET /api/consignments/track/:trackingNumber` | Allows 40 requests per IP per 15 minutes, using a `Map` in memory. Sets `RateLimit-*` headers; request 41 gets **429** with `Retry-After`. Stops people guessing tracking numbers. |
| [notFound.js](courier-backend/src/middleware/notFound.js) | After all routes | Any URL no router matched → **404** `{ message: "Route not found" }`. |
| [errorHandler.js](courier-backend/src/middleware/errorHandler.js) | Very last | The **error middleware**. Express knows it's one because it has **4 parameters** `(error, req, res, next)`. Uses `error.status` if it's a valid 4xx/5xx. Prisma codes `P2002` (unique clash), `P2004`, `P2034` (transaction conflict) become **409**; everything else becomes 500. It never leaks internal error text for 500s. |

There's also an inline middleware in [support.routes.js](courier-backend/src/routes/support.routes.js) named `customerOnly`. Agency staff also have platform role `CUSTOMER`, so it additionally refuses anyone whose token has an `agencyId`.

### 4.4 Services (shared helpers)

| File | What it does |
|---|---|
| [services/accountAccess.js](courier-backend/src/services/accountAccess.js) `checkAccountAccess(user)` | Runs at login, **after** the password or Google check passes. It blocks deleted or deactivated accounts (403). It finds which agency memberships are active (membership active **and** agency active). Staff whose agency was switched off get "Your courier agency is currently deactivated". Returns `{ activeMemberships }` or `{ error }`. |
| [services/audit.js](courier-backend/src/services/audit.js) `recordAudit(req, {...}, client)` | Writes a row to `AuditLog` (who, role, action, what entity, summary). Pass the transaction client `tx` so the log entry is saved or rolled back **together** with the change itself. |

### 4.5 Routes: the complete API table

Legend for **Guard**:
- `auth` = authenticateToken
- `CUSTOMER` / `PLATFORM_ADMIN` = authorizeRoles(...)
- `AA` = agency admin, `DIS` = dispatcher, `DW` = delivery worker (authorizeAgencyRoles)
- `public` = no login needed

#### Auth: `/api/auth` → [auth.routes.js](courier-backend/src/routes/auth.routes.js) (logic is written inside the route file)

| Method & path | Guard | What it does |
|---|---|---|
| POST `/api/auth/register` | public | Validates name, email, password (≥8 chars), lowercases the email, rejects duplicates (409), `bcrypt.hash(password, 12)`, creates a CUSTOMER. **Does not return a token**, so the frontend logs in right after. |
| POST `/api/auth/login` | public | Finds the user by email, `bcrypt.compare`, `checkAccountAccess`, builds the JWT payload `{userId, role}` plus `agencyId/agencyRole` if there is **exactly one** active membership. Returns `{ token, user }`. The same error, "Invalid email or password", is used for a wrong email **and** a wrong password, so attackers can't learn which emails exist. |
| POST `/api/auth/google` | public | Verifies the Google ID token with `google-auth-library` (`audience` = our client ID). Requires `email_verified`. Finds the user by `googleId`. If new: refuses when the email already has a password account (409, "never silently link"), otherwise creates a CUSTOMER. Then the same access check and JWT as login. |
| GET `/api/auth/me` | auth | Returns the decoded token (`req.user`). The frontend calls it on page load to check the saved session. |
| GET `/api/auth/admin-test` | auth + PLATFORM_ADMIN | Leftover test route. |

#### Health and test: `/api` → [health-routes.js](courier-backend/src/routes/health-routes.js), [test.routes.js](courier-backend/src/routes/test.routes.js)

| Method & path | Guard | What it does |
|---|---|---|
| GET `/api/health` | public | `{ success: true }`, used by Render or uptime checks |
| POST `/api/test` | public | Echoes the body back and `console.log`s it (leftover, see bugs) |

#### Agencies: `/api/agencies` → [agency.routes.js](courier-backend/src/routes/agency.routes.js) → [agency.controller.js](courier-backend/src/controllers/agency.controller.js) (+ admin.controller for the first two)

| Method & path | Guard | Controller | What it does |
|---|---|---|---|
| POST `/api/agencies` | auth + PLATFORM_ADMIN | `createAgency` (admin.controller) | Old path; same as POST /api/admin/agencies |
| GET `/api/agencies` | auth + PLATFORM_ADMIN | `listAgencies` (admin.controller) | Old path; same as GET /api/admin/agencies |
| GET `/api/agencies/serving?postalCodes=110001,400001` | auth | `getServingAgencies` | Active agencies whose service areas cover **all** given PINs (1 or 2). Used by the booking form and the location bar. |
| POST `/api/agencies/employees` | auth + AA | `createEmployee` | Creates a `User` **and** an `AgencyUser` membership (DISPATCHER or DELIVERY_WORKER) in one transaction; audited |
| GET `/api/agencies/employees` | auth + AA/DIS | `getEmployees` | Team list (dispatchers need it to assign parcels) |
| PATCH `/api/agencies/employees/:id/status` | auth + AA | `updateEmployeeStatus` | `{isActive}` turns a membership on or off; audited |
| POST `/api/agencies/service-areas` | auth + AA | `createServiceArea` | Adds a PIN code the agency serves (409 if it's already there) |
| GET `/api/agencies/service-areas` | auth + AA | `getServiceAreas` | The agency's PIN codes |

#### Consignments (parcels): `/api` → [consignment.routes.js](courier-backend/src/routes/consignment.routes.js) → [consignment.controller.js](courier-backend/src/controllers/consignment.controller.js)

| Method & path | Guard | Controller | What it does |
|---|---|---|---|
| POST `/api/consignments` | auth + CUSTOMER | `createConsignment` | Validates every field (Indian mobile regex, 6-digit PINs, weight up to 3 decimals), checks the agency is active **and** serves both PINs. Generates `CDM-` + 24 hex chars. Creates the parcel **and** the first status-history row (`null → CREATED`) in a transaction. |
| GET `/api/consignments` | auth + CUSTOMER | `listCustomerConsignments` | The customer's parcels, plus agency name, active booking, delivery person's **first name only**, and last attempt |
| GET `/api/agency/consignments` | auth + AA/DIS | `listAgencyConsignments` | Paginated agency parcels. Filters: `status`, `trackingNumber`, `q` (search), `assigned=yes/no`, `slot=booked/none` |
| PATCH `/api/agency/consignments/:id/status` | auth + AA/DIS | `updateConsignmentStatus` | Moves a parcel along the state machine. **Not** allowed to set DELIVERED or FAILED_DELIVERY (only the worker can). Locks the row (`FOR UPDATE`). On CANCELLED it also ends assignments and cancels confirmed bookings. |
| GET `/api/consignments/track/:trackingNumber` | **public** + rate limit | `trackConsignment` | Public tracking: status, history, agency name, slot. **No personal data.** Declared **before** `/consignments/:id` so "track" isn't read as an id. |
| GET `/api/consignments/:id` | auth | `getConsignment` | One parcel. The customer gets their own (`customerId` filter). Agency AA/DIS get their agency's parcel with customer, assignment and attempts. Workers are refused (they use the worker endpoint). |

#### Delivery: `/api/delivery` → [delivery.routes.js](courier-backend/src/routes/delivery.routes.js) → controllers in [controllers/delivery/](courier-backend/src/controllers/delivery/)

| Method & path | Guard | Controller (file) | What it does |
|---|---|---|---|
| GET `/delivery-slots/available?agencyId&date` | **public** | `listAvailableSlots` (slots) | Active slots of an active agency on a date, with `remaining > 0` |
| POST `/agency/delivery-slots` | AA | `createSlot` (slots) | `{date, startTime "HH:mm", endTime, capacity}`. Locks the agency row; the DB refuses overlapping slots. |
| GET `/agency/delivery-slots?date` | AA/DIS | `listAgencySlots` | Slots with booked/remaining counts (via `groupBy`) |
| PATCH `/agency/delivery-slots/:id` | AA | `updateSlot` | Change fields. Can't change time if it has confirmed bookings; capacity can't go below the bookings already made. |
| PATCH `/agency/delivery-slots/:id/deactivate` | AA | `deactivateSlot` | `isActive=false` (existing bookings stay) |
| PATCH `/agency/delivery-slots/:id/activate` | AA | `activateSlot` | Reopen (not for past dates) |
| POST `/bookings` | CUSTOMER | `createBooking` (bookings) | `{slotId, consignmentId}`. Locks parcel, then slot. Checks ownership, status, no existing booking, same agency, slot active, not past, **capacity**. Writes `Booking` + `BookingHistory(CREATED)`. |
| GET `/bookings?status&date` | CUSTOMER | `listCustomerBookings` | The customer's bookings |
| GET `/bookings/:id` | CUSTOMER | `getCustomerBooking` | One booking |
| DELETE `/bookings/:id` | CUSTOMER | `cancelBooking` | Cancel (refused once OUT_FOR_DELIVERY) |
| POST `/bookings/:id/reschedule` | CUSTOMER | `rescheduleBooking` | Move to another slot. Locks **both** slots in sorted order; same checks as create. |
| GET `/agency/overview?date` | AA/DIS | `getAgencyOverview` (overview) | Dashboard numbers: parcels by status, "need slot", "unassigned", today's slots and deliveries, open tickets |
| GET `/agency/reports?days&date` | AA/DIS | `getAgencyReports` | Delivered per day, bookings per day, attempt success rate, slot use, per-worker stats |
| GET `/agency/bookings` | AA/DIS | `listAgencyBookings` (bookings) | All agency bookings |
| GET `/agency/bookings/:id` | AA/DIS | `getAgencyBooking` | One booking |
| POST `/agency/consignments/:consignmentId/assignment` | AA/DIS | `assignWorker` (assignments) | `{employeeId}`. Ends the old active assignment and creates a new one (or returns the existing one if it's the same worker). |
| GET `/agency/assignments?active` | AA/DIS | `listAgencyAssignments` | All assignments |
| GET `/agency/assignments/:id` | AA/DIS | `getAgencyAssignment` | One |
| GET `/agency/delivery-attempts?date&consignmentId` | AA/DIS | `listAgencyDeliveryAttempts` (operations) | Attempts log |
| GET `/worker/assignments` | DW | `listWorkerAssignments` | Worker's assignment rows |
| GET `/worker/assignments/:id` | DW | `getWorkerAssignment` | One |
| GET `/worker/consignments` | DW | `listWorkerConsignments` (operations) | **Active** parcels assigned to me, with booked slot, plus agency name |
| GET `/worker/consignments/:id` | DW | `getWorkerConsignment` | One parcel with history and attempts (only if assigned to me) |
| PATCH `/worker/consignments/:id/status` | DW | `updateWorkerDeliveryStatus` | `{status}` only PICKED_UP / IN_TRANSIT / OUT_FOR_DELIVERY |
| POST `/worker/consignments/:id/attempts` | DW | `recordDeliveryAttempt` | `{status: SUCCESSFUL/FAILED, failureReason?, notes?}`. SUCCESSFUL → parcel DELIVERED, booking COMPLETED, assignment closed. FAILED → FAILED_DELIVERY. |
| GET `/worker/attempts?date` | DW | `listWorkerAttempts` | My recorded attempts (the "Done" screen) |

#### Platform admin: `/api/admin` → [admin.routes.js](courier-backend/src/routes/admin.routes.js) → [admin.controller.js](courier-backend/src/controllers/admin.controller.js)

`router.use(authenticateToken, authorizeRoles("PLATFORM_ADMIN"))` at the top protects **every** route below it in one line.

| Method & path | Controller | What it does |
|---|---|---|
| GET `/overview` | `getPlatformOverview` | Counts of agencies, customers, parcels by status, overdue parcels, pending bookings, active workers, open tickets, last 6 audit entries |
| GET `/agencies?q&status` | `listAgencies` | List with admins, PIN count, parcel counts |
| POST `/agencies` | `createAgency` | Creates agency + its admin user + membership + PIN codes in **one transaction**; audited |
| GET `/agencies/:id` | `getAgency` | Profile, staff, performance, slots, `canDelete` |
| PATCH `/agencies/:id` | `updateAgency` | Edit profile (slug can't change); audit records which fields changed |
| PATCH `/agencies/:id/status` | `setAgencyStatus` | Activate or deactivate (history kept) |
| DELETE `/agencies/:id` | `deleteAgency` | Only if the agency has **no** parcels, bookings or tickets; staff accounts are deactivated |
| POST `/agencies/:id/service-areas` | `addAgencyServiceAreas` | Add 1–200 PIN codes |
| GET `/customers?q&status&page` | `listCustomers` | Paginated. A "customer" = CUSTOMER role **and** no agency membership |
| GET `/customers/:id` | `getCustomer` | Profile + parcels + bookings + audit history + tickets |
| PATCH `/customers/:id/status` | `setCustomerStatus` | Deactivate or reactivate |
| DELETE `/customers/:id` | `deleteCustomer` | **Soft delete**: wipes name, email, phone and login; keeps parcels. Refused while parcels are in progress. Closes open tickets. |
| GET `/consignments?agencyId&status&flag&q&page` | `listAllConsignments` | Every parcel. `flag` = overdue / failed / unassigned |
| GET `/bookings?agencyId&status&date&page` | `listAllBookings` | Every booking |
| GET `/coverage?q` | `getCoverage` | PIN code → which agencies serve it |
| GET `/audit-logs?entityType&action&entityId&page` | `listAuditLogs` | Audit trail |

#### Support (customer care): `/api/support` → [support.routes.js](courier-backend/src/routes/support.routes.js) → [support.controller.js](courier-backend/src/controllers/support.controller.js)

| Method & path | Guard | Controller | What it does |
|---|---|---|---|
| GET `/agencies` | customerOnly | `listSupportAgencies` | Active agencies, plus `usedBefore` for ones the customer used |
| GET `/tickets?status=open\|closed` | customerOnly | `listCustomerTickets` | My tickets |
| POST `/tickets` | customerOnly | `createCustomerTicket` | `{category, subject, message, consignmentId?, agencyId?}`. **Routing rule:** a parcel ticket goes to that parcel's agency (read from the DB, never trusted from the client). A general ticket goes to the chosen agency, or to OnTime platform support if none is chosen. Max 10 per day; no duplicate open ticket per parcel + category. |
| GET `/tickets/:id` | customerOnly | `getCustomerTicket` | Thread (staff shown by first name only) |
| POST `/tickets/:id/messages` | customerOnly | `customerReply` | A reply reopens a RESOLVED or AWAITING_CUSTOMER ticket |
| POST `/tickets/:id/close` | customerOnly | `customerCloseTicket` | Close + SYSTEM note |
| GET `/agency/tickets` | AA/DIS | `listStaffTickets` | Agency's tickets, paginated, filters |
| GET `/agency/agents` | AA/DIS | `listSupportAgents` | Who can be assigned |
| GET `/agency/tickets/:id` | AA/DIS | `getStaffTicket` | Ticket detail |
| POST `/agency/tickets/:id/messages` | AA/DIS | `staffReply` | Reply + new status; auto-assigns the replier if the ticket is unassigned |
| PATCH `/agency/tickets/:id` | AA/DIS | `updateStaffTicket` | status / priority / assignee |
| GET/POST/PATCH `/admin/tickets...` | PLATFORM_ADMIN | same functions | Platform admin **reads all** tickets but may only **act on** tickets with no agency (`assertCanAct`) |

The same controller serves both agency staff and the platform admin. It tells them apart with `req.agency`: that is set for agency staff and missing for the platform admin.

### 4.6 Controllers: patterns worth understanding

**[controllers/delivery/shared.js](courier-backend/src/controllers/delivery/shared.js)** is the toolbox for the delivery controllers:
- `ApiError` + `fail(status, msg)`: **throw** an error with an HTTP status from anywhere, even deep inside a transaction. `sendControllerError` turns it into the JSON response.
- `isUuid`, `isValidTrackingNumber`, `dateOnly` (strict `YYYY-MM-DD`, rejects 2024-02-30 and past dates), `timeOnly` (`HH:mm`).
- `VALID_CONSIGNMENT_TRANSITIONS`: the state machine (see §8).
- `slotView`, `bookingView`: **view/projection functions** that pick only the fields the client should see (hides `customerId`, phone numbers and so on).
- `lockAgency/lockConsignment/lockSlot/lockBooking`: `SELECT ... FOR UPDATE` row locks (see glossary). `lockSlots` sorts ids first so two transactions always lock in the same order (prevents **deadlocks**).
- `isDatabaseConflict`: recognises conflict error codes (P2002, P2034, 23505 unique, 23P01 exclusion).

**How double-booking is prevented (a classic interview question):**
1. `prisma.$transaction(async (tx) => ...)` opens a DB transaction.
2. `lockConsignment` then `lockSlot` (`FOR UPDATE`). Any other request touching the same slot now **waits**.
3. Count confirmed bookings → compare with capacity.
4. Create the booking.
5. Commit; the locks are released.
6. Safety net: a **partial unique index** `Booking_one_confirmed_per_consignment_key` means a parcel can never have two CONFIRMED bookings, even if the code had a bug.

**Optimistic check** in `updateConsignmentStatus`: `updateMany({ where: { id, status: current.status } })`. If someone else changed the status in between, `count` is 0 and we return 409.

**Error style:** two styles exist side by side.
- Older controllers return objects like `{ error: "slot_not_found" }` and map them to responses afterwards (bookings.controller).
- Newer ones call `fail(404, "...")` (slots, operations, admin, support).

Both work; `fail` is shorter.

### 4.7 Prisma and the database

**Prisma** is the **ORM**: you describe tables in [schema.prisma](courier-backend/prisma/schema.prisma), and it generates a JavaScript client (`prisma.user.findMany(...)`) so you rarely write SQL.

**Workflow:** edit `schema.prisma` → `prisma migrate dev --name x` (creates a SQL file in `prisma/migrations/`) → `prisma generate` (regenerates `src/generated/prisma-js`) → in production `prisma migrate deploy` (`npm run db:migrate`).

#### Enums (fixed lists of allowed values)
`PlatformRole` (CUSTOMER, PLATFORM_ADMIN), `AgencyRole` (AGENCY_ADMIN, DISPATCHER, DELIVERY_WORKER), `ConsignmentStatus` (8 states), `BookingStatus`, `BookingHistoryAction`, `TicketStatus`, `TicketCategory`, `TicketPriority`, `DeliveryAttemptStatus`.

#### The 14 models (tables)

| Model | Meaning | Key fields / rules |
|---|---|---|
| `User` | Every person | `email` unique, `passwordHash` (null for Google-only), `googleId` unique, `platformRole`, `isActive`, `deletedAt` (soft delete) |
| `CourierAgency` | A courier company | `slug` unique, `isActive`, contact info |
| `AgencyUser` | **Join table**: which user works at which agency in which role | `@@unique([userId, agencyId])`; this makes the relation **many-to-many** |
| `ServiceArea` | A PIN code an agency serves | `@@unique([agencyId, postalCode])` |
| `Consignment` | A parcel | `trackingNumber` unique, sender/receiver details, `packageWeight Decimal(8,3)`, `status` |
| `ConsignmentStatusHistory` | Every status change (`from → to`, who, when) | Powers the timelines |
| `DeliverySlot` | A time window an agency offers | `date @db.Date`, `startTime/endTime @db.Time`, `capacity` |
| `Booking` | A parcel booked into a slot | **Copies** `slotDate/startTime/endTime` (a **snapshot**, so history stays correct even if the slot is edited later) |
| `BookingHistory` | CREATED / CANCELLED / RESCHEDULED / COMPLETED with from/to times | |
| `DeliveryAssignment` | Parcel ↔ worker | `isActive`, `unassignedAt`; only one active per parcel (partial unique index) |
| `DeliveryAttempt` | One delivery try | `status`, `failureReason` (DB CHECK: required when FAILED) |
| `AuditLog` | Admin and important actions | `metadata Json` |
| `SupportTicket` | Customer care ticket | `number` like `TKT-1A2B3C4D`, `agencyId` null = platform ticket |
| `SupportMessage` | Messages in a ticket | `authorSide` CUSTOMER / AGENCY / PLATFORM / SYSTEM |

#### Relationships in one picture

```
User ─┬─< AgencyUser >── CourierAgency ─┬─< ServiceArea
      │                                 ├─< DeliverySlot ─< Booking
      ├─< Consignment (as customer) >───┤
      │        ├─< ConsignmentStatusHistory
      │        ├─< Booking ─< BookingHistory
      │        ├─< DeliveryAssignment >── User (as employee)
      │        └─< DeliveryAttempt
      ├─< SupportTicket ─< SupportMessage
      └─< AuditLog (as actor)
  ( ─< means "one to many" )
```

`onDelete` rules:
- **Cascade**: delete the children too (agency → its slots and memberships).
- **Restrict**: refuse to delete while children exist (you can't delete a user who has parcels).
- **SetNull**: keep the row but blank the link (the audit log keeps the entry if the actor is removed).

#### Migrations (in order)
1. `20261113082812_init`: users, agencies, memberships
2. `20261114154346_add_service_area`
3. `20261115155605_add_consignments`
4. `20261118110000_delivery_workflow`: slots, bookings, assignments, attempts, **plus hand-written SQL Prisma can't express**:
   - `CHECK ("startTime" < "endTime")`, `CHECK ("capacity" > 0)`, CHECK that a failed attempt has a reason
   - partial unique indexes: one CONFIRMED booking per parcel; one active assignment per parcel
   - `EXCLUDE USING gist (... tsrange(...) WITH &&)`: **no two overlapping slots for the same agency and date** (needs the `btree_gist` extension)
5. `20261121173646_add_google_auth_fields`
6. `20261129120331_platform_admin`: isActive/deletedAt, agency profile fields, AuditLog
7. `20261129134714_customer_care`: tickets and messages

#### Seeds
- [prisma/seed.js](courier-backend/prisma/seed.js): **upserts** the platform admin from `ADMIN_EMAIL/ADMIN_PASSWORD` (creates it, or updates the password and role if it already exists).
- [prisma/seed-demo.js](courier-backend/prisma/seed-demo.js): demo customer `customer@swiftslot.test / Customer@123`, "SwiftSlot Demo Courier", 4 PIN codes, 4 daily slots × 7 days, one parcel. It refuses to run with `NODE_ENV=production`.

#### Generated client
`src/generated/prisma-js/` is what the code imports (gitignored, rebuilt by `npm run prisma:generate`). There is also an old `src/generated/prisma/` folder from an earlier generator setting. **Nothing uses it.**

### 4.8 Tests

[tests/delivery.test.js](courier-backend/tests/delivery.test.js) uses Node's built-in `node:test` + `assert`. Its 9 tests cover **pure helper functions only**: date and time parsing, `slotView` never giving negative capacity, `bookingView` hiding personal data, tracking-number format, the transition table, that the migration SQL contains the constraints, conflict-code recognition, and the rate limiter blocking request 41.

**What's not tested:** no route is ever called and the database is never touched. See [§12](#12-tests-you-should-add).

### 4.9 Docs and other files
- [API.md](courier-backend/API.md) (80 lines): short API notes
- [BACKEND_LEARNING.md](courier-backend/BACKEND_LEARNING.md) (162 lines): your earlier learning notes
- [README.MD](courier-backend/README.MD): setup
- `skills-lock.json`: a tooling file, not used by the app

---

## 5. Login and roles in depth

### 5.1 The login page, start to finish

**Files:** [pages/Login.jsx](frontend/src/pages/Login.jsx), [components/AuthLayout.jsx](frontend/src/components/AuthLayout.jsx), [components/GoogleSignInButton.jsx](frontend/src/components/GoogleSignInButton.jsx), [auth/AuthContext.jsx](frontend/src/auth/AuthContext.jsx), [services/api.js](frontend/src/services/api.js), [services/session.js](frontend/src/services/session.js), [routes/guards.jsx](frontend/src/routes/guards.jsx), backend [auth.routes.js](courier-backend/src/routes/auth.routes.js).

```
1. User types email + password, ticks "Remember me", presses "Log in"
2. Login.jsx handleSubmit → useAuth().login({ email, password, remember })
3. AuthContext.login → authApi.login → POST /api/auth/login  (auth:false = no token header)
4. Backend: find user → bcrypt.compare → checkAccountAccess → jwt.sign({userId, role, agencyId?, agencyRole?})
   ← { token, user: { id, name, email, role, agency: {id, role} | null } }
5. AuthContext.startSession → session.saveSession(token, user, {persist: remember})
      remember ON  → localStorage   (survives closing the browser)
      remember OFF → sessionStorage (gone when the tab closes)
   → setToken / setUser  (React state changes)
6. Login.jsx is wrapped in <PublicOnlyRoute>. It now sees isAuthenticated = true
   → <Navigate to={homePath}>  e.g. /agency
7. getHomePath(user) in auth/roles.js decides the dashboard:
      role === PLATFORM_ADMIN          → /admin
      agency.role === DELIVERY_WORKER  → /worker
      agency.role === AGENCY_ADMIN/DISPATCHER → /agency
      otherwise                         → /customer
```

**Google login:** `GoogleSignInButton` loads Google's script, shows the official button, and receives a `credential` (a Google-signed ID token). That goes to `POST /api/auth/google`. The backend verifies it and returns **our own** JWT, so from then on it's identical to a password login.

**Signup** ([Signup.jsx](frontend/src/pages/Signup.jsx)): validates on the client (same rules as the server) → `register()` → `POST /api/auth/register` → then automatically `login()`. Public signup can only create **customers**:
- agency staff are created by their agency admin (`POST /api/agencies/employees`);
- agency admins are created by the platform admin (`POST /api/admin/agencies`).

**After a page refresh:** `AuthProvider` reads the token from storage and calls `GET /api/auth/me`.
- If the response is 401, `api.js` calls the registered `onUnauthorized` handler → `logout()`.
- If the server is down (status 0), it keeps you logged in.

While this check runs, `isLoading` is true and the guards show "Loading your session…".

### 5.2 Two layers of roles

```
Platform role (User.platformRole):     CUSTOMER  |  PLATFORM_ADMIN
Agency role   (AgencyUser.role):       AGENCY_ADMIN | DISPATCHER | DELIVERY_WORKER
```

A delivery worker is a `User` with platformRole **CUSTOMER** plus an `AgencyUser` row with role DELIVERY_WORKER. That's why:
- the frontend checks the **agency role first** (`getAppRole`);
- the support routes need the extra `customerOnly` check;
- there's a gap in other customer routes (see bug **B1**).

### 5.3 Frontend guards ([routes/guards.jsx](frontend/src/routes/guards.jsx))

| Guard | Rule |
|---|---|
| `ProtectedRoute` | Not logged in → `/login` (remembers where you were going in `state.from`). With `allow=[...]`, the wrong role → your own home. |
| `PublicOnlyRoute` | Logged in → your home (or back to `state.from`) |
| `RoleRedirect` | `/dashboard` → your home |

⚠️ **Frontend guards are only for user experience, not security.** Anyone can edit the JavaScript in their browser. The **real** protection is the backend middleware.

---

## 6. Frontend, file by file

### 6.1 Start-up and routing

| File | What it does |
|---|---|
| [index.html](frontend/index.html) | The single HTML page; React mounts into `<div id="root">` |
| [vite.config.js](frontend/vite.config.js) | React plugin + a **dev proxy**: `/api/*` → `http://localhost:5001`, so the browser sees one origin and needs no CORS locally |
| [src/main.jsx](frontend/src/main.jsx) | `createRoot(...).render(<StrictMode><BrowserRouter><AuthProvider><App/>`. Wraps the whole app with the router and the auth state. |
| [src/App.jsx](frontend/src/App.jsx) | Top-level routes: public (`/`, `/login`, `/signup`), `/dashboard`, and `/customer/*`, `/worker/*`, `/agency/*`, `/admin/*`, each behind `ProtectedRoute allow=[role]`. The `/*` means "this component has its own nested routes". |
| [pages/CustomerDashboard.jsx](frontend/src/pages/CustomerDashboard.jsx) | Customer sub-routes, wrapped in `LocationProvider`, plus the `LocationPicker` dialog |
| [pages/WorkerDashboard.jsx](frontend/src/pages/WorkerDashboard.jsx) | Worker sub-routes |
| [pages/AgencyDashboard.jsx](frontend/src/pages/AgencyDashboard.jsx) | Agency sub-routes. Loads the agency name once from `overview` and shares `{agency, role, isAdmin}` through `AgencyContext`. `service-areas` is admin-only. |
| [pages/AdminDashboard.jsx](frontend/src/pages/AdminDashboard.jsx) | Platform admin sub-routes |
| [pages/Landing.jsx](frontend/src/pages/Landing.jsx), [NotFound.jsx](frontend/src/pages/NotFound.jsx) | Marketing page; 404 page |

### 6.2 Auth folder

| File | What it does |
|---|---|
| [auth/AuthContext.jsx](frontend/src/auth/AuthContext.jsx) | `AuthProvider`: holds `user`, `token`, `isLoading`; exposes `login`, `loginWithGoogle`, `register`, `logout`, `appRole`, `homePath` |
| [auth/useAuth.js](frontend/src/auth/useAuth.js) | Creates `AuthContext` and the `useAuth()` hook (throws if used outside the provider) |
| [auth/roles.js](frontend/src/auth/roles.js) | `APP_ROLES`, `HOME_PATHS`, `getAppRole(user)`, `getHomePath(user)` |

### 6.3 Services (talking to the outside world)

| File | What it does |
|---|---|
| [services/api.js](frontend/src/services/api.js) | **The single gateway to the backend.** `request()` builds the URL and query string, adds JSON headers and `Authorization: Bearer`, calls `fetch`, parses JSON, throws `ApiError(message, status, data)`. Status 0 means "couldn't reach the server"; it gives friendly text for 502/503/504. Grouped API objects: `authApi`, `customerApi`, `agencyApi`, `workerApi`, `adminApi`, `supportApi`, `agencySupportApi`, `platformSupportApi`, `trackingApi`. **To find which backend route a page uses, look up its `xxxApi.method` here.** |
| [services/session.js](frontend/src/services/session.js) | Reads and writes the token + user in `localStorage` / `sessionStorage` (keys `ontime.token`, `ontime.user`), always wrapped in try/catch in case storage is blocked |
| [services/geocoding.js](frontend/src/services/geocoding.js) | OpenStreetMap Nominatim: `reverseGeocode` (map pin → address and PIN), `lookupPostalCode` (PIN → map centre). A promise **queue/throttle** keeps it to ≤1 request per second (Nominatim's rule). |

### 6.4 Hooks (reusable stateful logic)

| Hook | How it works |
|---|---|
| [hooks/useApiData.js](frontend/src/hooks/useApiData.js) | `useApiData(loadFn, {key, select, initial})` → `{ data, loading, error, reload }`. It runs `loadFn` in a `useEffect`. A `cancelled` flag stops state updates after unmount. `key` changes (for example a filter) trigger a reload, and stale data for an old key is hidden. `reload({quiet:true})` refreshes without flashing "Loading". **Almost every page uses it.** |
| [hooks/useUrlFilters.js](frontend/src/hooks/useUrlFilters.js) | Keeps filters in the URL query string (`?status=open&page=2`), so a filtered view can be bookmarked or shared. `update({key: value})` sets a filter; an empty value removes it. |
| [location/useServiceability.js](frontend/src/location/useServiceability.js) | `useServiceability(pin)` → calls `GET /api/agencies/serving` → `{status, agencies}` |
| [location/useSavedLocation.js](frontend/src/location/useSavedLocation.js) | Context + `useSavedLocation()` hook |

### 6.5 Contexts (shared state)

| File | Shares |
|---|---|
| [auth/AuthContext.jsx](frontend/src/auth/AuthContext.jsx) | Logged-in user (whole app) |
| [location/LocationContext.jsx](frontend/src/location/LocationContext.jsx) | The customer's "my location" (like a food-delivery app header). Stored in `localStorage` **per user id**; never sent to the backend. Asks once per browser session. |
| [pages/agency/agencyContext.js](frontend/src/pages/agency/agencyContext.js) | `{agency, role, isAdmin}` for the agency pages + `AGENCY_NEXT_STATUS` (which buttons to show) + `localToday()` |

### 6.6 Utils

| File | What it does |
|---|---|
| [utils/format.js](frontend/src/utils/format.js) | Labels and formatting: `CONSIGNMENT_STATUS_LABELS` (customer wording: CREATED and CONFIRMED both read "Booked"), `STAFF_STATUS_LABELS`, `HISTORY_LABELS`, dates and times, `toDateInput` (local `YYYY-MM-DD`), `isBookable`, `slotKey` |
| [utils/delivery.js](frontend/src/utils/delivery.js) | `deliveryState(parcel)`: what the customer should read ("Arriving today, 15:00–18:00", "We couldn't deliver it", "Your slot has passed"...). `sortActive` puts the most urgent first. `canScheduleSlot` mirrors the backend rule. |
| [utils/support.js](frontend/src/utils/support.js) | Ticket category, status and priority labels and colours |
| [pages/worker/workerFlow.js](frontend/src/pages/worker/workerFlow.js) | `NEXT_STEP` (the single next button for a worker), `canAttempt`, `FAILURE_REASONS`, `groupDeliveries` (today / overdue / later / no slot), Google Maps link, `tel:` link |

### 6.7 Components that are actually used

| Component | Used by | What it is |
|---|---|---|
| `PublicLayout`, `AuthLayout` (+ `AuthTabs`), `Brand`, `art/RouteArt` | Landing, Login, Signup | Public page frames and artwork |
| `GoogleSignInButton` | Login, Signup | Google Identity Services button |
| `DashboardShell` | `CustomerShell`, `WorkerShell` | Header with user name, logout, section tabs |
| `ConsoleShell` | `AgencyShell`, `PlatformShell` | Sidebar console layout with a mobile menu |
| `StatusBadge`, `StatusTimeline` | Many | Coloured status pill; history timeline |
| `ParcelCard`, `ActiveDeliveryCard`, `BookingHistoryList`, `SlotCard`, `StatTile`, `DailyBarChart`, `Pager` | Customer / agency / platform | Display blocks |
| `ConfirmDialog`, `CancelSlotDialog` | Many | "Are you sure?" modal; cancel-slot modal (calls `customerApi.cancelBooking`) |
| `location/LocationBar`, `LocationPicker`, `MapPicker` (lazy-loaded), `ServiceabilityNote` | Customer | Location header, picker dialog, Leaflet map, "N couriers serve this PIN" |
| `support/TicketThread`, `StaffTicketList`, `StaffTicketDetail` | Customer + agency + platform | Shared support UI. The list and detail take an `api` prop, so **one component serves both** agency (`agencySupportApi`) and platform (`platformSupportApi`). |

---

## 7. The four users

Format: **Screen (URL) → page component → API function → backend route → controller → tables touched.**

### 7.1 Customer (`/customer/*`)

| Screen | Component | API call(s) | Backend route → controller | Tables |
|---|---|---|---|---|
| Home `/customer` | [CustomerHome.jsx](frontend/src/pages/customer/CustomerHome.jsx) | `customerApi.listConsignments`, `customerApi.listBookings`, cancel via `CancelSlotDialog` → `customerApi.cancelBooking` | GET `/api/consignments` → `listCustomerConsignments`; GET `/api/delivery/bookings` → `listCustomerBookings`; DELETE `/api/delivery/bookings/:id` → `cancelBooking` | Consignment, Booking, DeliveryAssignment, DeliveryAttempt, BookingHistory |
| Location bar (every page) | `LocationBar`, `LocationPicker`, `MapPicker` | `useServiceability` → `customerApi.servingAgencies`; Nominatim (external) | GET `/api/agencies/serving` → `getServingAgencies` | CourierAgency, ServiceArea |
| Book a parcel `/customer/consignments/new` | [Booking.jsx](frontend/src/pages/Booking.jsx) | `servingAgencies([fromPIN, toPIN])` (300 ms debounce), then `createConsignment` | GET `/api/agencies/serving`; POST `/api/consignments` → `createConsignment` | Consignment, ConsignmentStatusHistory |
| Choose slot `/customer/consignments/:id/slots` | [SlotSelection.jsx](frontend/src/pages/SlotSelection.jsx) | `getConsignment`, `availableSlots({agencyId, date})`, then `createBooking` **or** `rescheduleBooking`; on 409 it reloads slots | GET `/api/consignments/:id`; GET `/api/delivery/delivery-slots/available`; POST `/api/delivery/bookings` or `/bookings/:id/reschedule` | DeliverySlot, Booking, BookingHistory |
| Parcel detail `/customer/consignments/:id` | [ConsignmentDetail.jsx](frontend/src/pages/customer/ConsignmentDetail.jsx) | `getConsignment`, cancel slot | GET `/api/consignments/:id` → `getConsignment` | Consignment + history + booking |
| My parcels `/customer/parcels` | [ParcelsPage.jsx](frontend/src/pages/customer/ParcelsPage.jsx) | `listConsignments` | GET `/api/consignments` | Consignment |
| History `/customer/bookings` | [BookingHistoryPage.jsx](frontend/src/pages/customer/BookingHistoryPage.jsx) | `listBookings` | GET `/api/delivery/bookings` | Booking |
| Track `/customer/track?number=` | [Tracking.jsx](frontend/src/pages/Tracking.jsx) | `trackingApi.track` | GET `/api/consignments/track/:n` (public, rate-limited) → `trackConsignment` | Consignment, history, Booking |
| Help `/customer/support` | [SupportPage.jsx](frontend/src/pages/customer/SupportPage.jsx) | `supportApi.listTickets` | GET `/api/support/tickets` | SupportTicket |
| New request `/customer/support/new` | [SupportNew.jsx](frontend/src/pages/customer/SupportNew.jsx) | `listConsignments`, `supportApi.agencies`, `createTicket` | POST `/api/support/tickets` → `createCustomerTicket` | SupportTicket, SupportMessage |
| Ticket `/customer/support/:id` | [SupportTicket.jsx](frontend/src/pages/customer/SupportTicket.jsx) | `getTicket`, `reply`, `close` | `/api/support/tickets/:id`, `/messages`, `/close` | SupportTicket, SupportMessage |

### 7.2 Agency admin and dispatcher (`/agency/*`)

Both see the same console; `isAdmin` hides admin-only controls, and the backend enforces the same rule. Shell: [AgencyShell.jsx](frontend/src/pages/agency/AgencyShell.jsx).

| Screen | Component | API call(s) | Backend → controller | Who |
|---|---|---|---|---|
| Overview `/agency` | [AgencyOverview.jsx](frontend/src/pages/agency/AgencyOverview.jsx) | `agencyApi.overview({date: localToday()})` | GET `/api/delivery/agency/overview` → `getAgencyOverview` | AA, DIS |
| Consignments `/agency/consignments` | [AgencyConsignments.jsx](frontend/src/pages/agency/AgencyConsignments.jsx) | `listConsignments({status,q,assigned,slot,page})` | GET `/api/agency/consignments` → `listAgencyConsignments` | AA, DIS |
| Parcel detail `/agency/consignments/:id` | [AgencyConsignmentDetail.jsx](frontend/src/pages/agency/AgencyConsignmentDetail.jsx) | `getConsignment`, `listEmployees`, `updateStatus`, `assignWorker` | GET `/api/consignments/:id`; GET `/api/agencies/employees`; PATCH `/api/agency/consignments/:id/status` → `updateConsignmentStatus`; POST `/api/delivery/agency/consignments/:id/assignment` → `assignWorker` | AA, DIS |
| Bookings | [AgencyBookings.jsx](frontend/src/pages/agency/AgencyBookings.jsx) | `listBookings` | GET `/api/delivery/agency/bookings` | AA, DIS |
| Delivery slots | [AgencySlots.jsx](frontend/src/pages/agency/AgencySlots.jsx) | `listSlots`, `createSlot`, `updateSlot`, `deactivateSlot`, `activateSlot` | `/api/delivery/agency/delivery-slots...` → slots.controller | read: AA, DIS · change: **AA** |
| Workers | [AgencyWorkers.jsx](frontend/src/pages/agency/AgencyWorkers.jsx) | `listEmployees`, `listAssignments`, `createEmployee`, `setEmployeeActive` | `/api/agencies/employees...` → agency.controller; GET `/api/delivery/agency/assignments` | list: AA, DIS · change: **AA** |
| Delivery attempts | [AgencyAttempts.jsx](frontend/src/pages/agency/AgencyAttempts.jsx) | `listAttempts({date})` | GET `/api/delivery/agency/delivery-attempts` | AA, DIS |
| Service areas | [AgencyServiceAreas.jsx](frontend/src/pages/agency/AgencyServiceAreas.jsx) | `listServiceAreas`, `createServiceArea` | `/api/agencies/service-areas` | **AA only** |
| Reports | [AgencyReports.jsx](frontend/src/pages/agency/AgencyReports.jsx) | `reports({days, date})` | GET `/api/delivery/agency/reports` → `getAgencyReports` | AA, DIS |
| Customer care | [AgencySupport.jsx](frontend/src/pages/agency/AgencySupport.jsx) → `StaffTicketList` | `agencySupportApi.listTickets` | GET `/api/support/agency/tickets` | AA, DIS |
| Ticket | [AgencySupportTicket.jsx](frontend/src/pages/agency/AgencySupportTicket.jsx) → `StaffTicketDetail` | `getTicket`, `reply`, `update`, `agents` | `/api/support/agency/tickets/:id...` | AA, DIS |

### 7.3 Delivery worker (`/worker/*`)

A mobile-first flow. Shell: [WorkerShell.jsx](frontend/src/pages/worker/WorkerShell.jsx).

| Screen | Component | API call(s) | Backend → controller |
|---|---|---|---|
| My deliveries `/worker` | [WorkerHome.jsx](frontend/src/pages/worker/WorkerHome.jsx) | `workerApi.listDeliveries` → grouped by `groupDeliveries` (today / overdue / later / no slot) | GET `/api/delivery/worker/consignments` → `listWorkerConsignments` |
| One delivery `/worker/deliveries/:id` | [WorkerDelivery.jsx](frontend/src/pages/worker/WorkerDelivery.jsx) | `getDelivery`, `updateStatus` (the `NEXT_STEP` button), `recordAttempt` (Delivered / Failed + reason) | GET `/worker/consignments/:id`; PATCH `/worker/consignments/:id/status` → `updateWorkerDeliveryStatus`; POST `/worker/consignments/:id/attempts` → `recordDeliveryAttempt` |
| Done `/worker/done` | [WorkerDone.jsx](frontend/src/pages/worker/WorkerDone.jsx) | `listAttempts({date})` | GET `/api/delivery/worker/attempts` → `listWorkerAttempts` |

The worker also gets call (`tel:`) and Google Maps links built in `workerFlow.js`, with no backend involved.

### 7.4 Platform admin (`/admin/*`)

Shell: [PlatformShell.jsx](frontend/src/pages/platform/PlatformShell.jsx). Everything hits `/api/admin/*` → [admin.controller.js](courier-backend/src/controllers/admin.controller.js), except support.

| Screen | Component | API call(s) | Backend → controller |
|---|---|---|---|
| Overview `/admin` | [PlatformOverview.jsx](frontend/src/pages/platform/PlatformOverview.jsx) | `adminApi.overview` | GET `/overview` → `getPlatformOverview` |
| Agencies | [PlatformAgencies.jsx](frontend/src/pages/platform/PlatformAgencies.jsx) | `listAgencies({q,status})` | GET `/agencies` |
| New agency | [PlatformAgencyNew.jsx](frontend/src/pages/platform/PlatformAgencyNew.jsx) | `createAgency` | POST `/agencies` → `createAgency` |
| Agency detail | [PlatformAgencyDetail.jsx](frontend/src/pages/platform/PlatformAgencyDetail.jsx) | `getAgency`, `updateAgency`, `setAgencyActive`, `deleteAgency`, `addServiceArea`, `auditLogs` | `/agencies/:id`, `/status`, `/service-areas`, `/audit-logs` |
| Customers | [PlatformCustomers.jsx](frontend/src/pages/platform/PlatformCustomers.jsx) | `listCustomers` | GET `/customers` |
| Customer detail | [PlatformCustomerDetail.jsx](frontend/src/pages/platform/PlatformCustomerDetail.jsx) | `getCustomer`, `setCustomerActive`, `deleteCustomer` | `/customers/:id`, `/status`, DELETE |
| Consignments | [PlatformConsignments.jsx](frontend/src/pages/platform/PlatformConsignments.jsx) | `listConsignments`, `listAgencies` (filter dropdown) | GET `/consignments` |
| Bookings | [PlatformBookings.jsx](frontend/src/pages/platform/PlatformBookings.jsx) | `listBookings`, `listAgencies` | GET `/bookings` |
| PIN coverage | [PlatformCoverage.jsx](frontend/src/pages/platform/PlatformCoverage.jsx) | `coverage({q})` | GET `/coverage` |
| Audit log | [PlatformAudit.jsx](frontend/src/pages/platform/PlatformAudit.jsx) | `auditLogs` | GET `/audit-logs` |
| Support | [PlatformSupport.jsx](frontend/src/pages/platform/PlatformSupport.jsx), [PlatformSupportTicket.jsx](frontend/src/pages/platform/PlatformSupportTicket.jsx) | `platformSupportApi.*` | `/api/support/admin/tickets...` |

---

## 8. The parcel life cycle

From `VALID_CONSIGNMENT_TRANSITIONS` in [shared.js](courier-backend/src/controllers/delivery/shared.js):

```
                 agency                agency/worker         agency/worker              agency/worker
  CREATED ──────────────► CONFIRMED ──────────────► PICKED_UP ──────────► IN_TRANSIT ─────────────► OUT_FOR_DELIVERY
     │  (customer books)      │                                              │   ▲                         │      │
     │                        │                                              │   │                 worker │      │ worker
     └──► CANCELLED ◄─────────┘  (agency only, before pickup)               ▼   │                SUCCESSFUL│      │ FAILED
                                                                    FAILED_DELIVERY ◄─────────────────────┼──────┘
                                                                         │  retry: back to OUT_FOR_DELIVERY or IN_TRANSIT
                                                                         ▼
                                                                     DELIVERED  (terminal; booking → COMPLETED, assignment closed)
```

Who may do what:
- **Customer:** creates a parcel (CREATED); books, reschedules or cancels the **slot** while the parcel isn't OUT_FOR_DELIVERY or terminal.
- **Agency AA/DIS:** any transition **except** DELIVERED and FAILED_DELIVERY; cancelling also cancels the booking and assignment.
- **Worker** (only if assigned): PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, then records an attempt (SUCCESSFUL → DELIVERED, FAILED → FAILED_DELIVERY). A new attempt from FAILED_DELIVERY first moves the parcel back to OUT_FOR_DELIVERY automatically.

---

## 9. Keywords glossary

### Backend / Node / Express
| Keyword | Meaning in this project |
|---|---|
| **ES modules** (`"type":"module"`) | Lets you use `import x from "y"` instead of `require()`. File paths need the `.js` extension. |
| **Express app / Router** | `app` is the server; `express.Router()` is a mini-app for a group of routes, mounted with `app.use("/api/admin", router)` |
| **Middleware / `next()`** | A function that runs before the controller; `next()` passes control on, and `next(error)` jumps to the error handler |
| **Middleware factory** | A function that *returns* a middleware, e.g. `authorizeRoles("CUSTOMER")` |
| **Spread of middleware** `...agencyAdmin` | `agencyAdmin` is an array `[authenticateToken, authorizeAgencyRoles("AGENCY_ADMIN")]`; `...` spreads it into the route's argument list |
| **Controller** | The function that does the work for one endpoint and sends the response |
| **`req.params` / `req.query` / `req.body`** | `/bookings/:id` → `req.params.id`; `?date=...` → `req.query.date`; JSON body → `req.body` |
| **HTTP status codes** | 200 OK · 201 Created · 400 bad input · 401 not logged in or bad token · 403 logged in but not allowed · 404 not found · 409 conflict (duplicate or changed meanwhile) · 422 understood but breaks a business rule · 429 too many requests · 500 server bug · 503 try again |
| **CORS** | A browser rule: a page from origin A may call API origin B only if B says so (the `Access-Control-Allow-Origin` header) |
| **dotenv / env variables** | Secrets and config in `.env`, read via `process.env.X`, never committed |
| **JWT** (JSON Web Token) | `header.payload.signature`, Base64 encoded. The server signs it with `JWT_SECRET`; anyone can **read** the payload, but nobody can **change** it without the secret. Stateless: the server doesn't store sessions. |
| **Bearer token** | Sending the JWT as `Authorization: Bearer <token>` |
| **bcrypt / hash / salt / cost 12** | A one-way password hash with a random salt; `12` = 2¹² rounds (slow on purpose so brute force is expensive). `bcrypt.compare` checks a password against the hash. |
| **OAuth / Google ID token / `sub` / `aud` / `email_verified`** | Google signs a token about the user. `sub` = Google's permanent user id, `aud` = which app it was issued for (must equal our client ID). |
| **Graceful shutdown / SIGINT / SIGTERM** | OS signals to stop; we finish requests and close the DB cleanly |
| **Rate limiting** | Capping requests per IP per time window (429 when over) |
| **Health check** | A cheap endpoint (`/api/health`) for monitors |
| **Tenant / multi-tenancy / tenant scoping** | Each agency is a "tenant". Every agency query includes `agencyId: req.agency.id` so tenants never see each other's data. |
| **RBAC** | Role-Based Access Control: what you can do depends on your role |
| **Soft delete** | Mark as deleted (`deletedAt`) and wipe personal data instead of removing the row, so history stays intact |
| **Audit log** | A permanent record of who did what and when |
| **PII** | Personally Identifiable Information (name, phone, email); the code deliberately hides it in public tracking and customer views |
| **Projection / view function** | `bookingView`, `slotView`, `ticketView`: shape the DB row into exactly what the client may see |
| **Optional chaining `?.` / nullish `??`** | `a?.b` is undefined instead of crashing if `a` is null; `x ?? y` = y only if x is null or undefined |
| **Conditional spread** `...(cond ? {k:v} : {})` | Adds a key to an object only when the condition is true; used for building Prisma `where` filters |
| **`node --test` / `assert`** | Node's built-in test runner and assertion library |
| **`node --watch`** | Restarts the server when files change (like nodemon) |
| **Docker / docker compose / volume** | Runs Postgres in a container; the volume keeps data when the container is removed |

### Database / Prisma / SQL
| Keyword | Meaning |
|---|---|
| **ORM** | Object-Relational Mapper: write `prisma.user.findMany()` instead of SQL |
| **schema.prisma / model / enum / field attributes** | `@id`, `@default(uuid())`, `@unique`, `@updatedAt` (auto-set on update), `@db.Uuid`/`@db.Date`/`@db.Time(0)`/`@db.Decimal(8,3)` (exact Postgres types) |
| **`@@unique` / `@@index`** | Unique across several columns / an index to speed up queries on those columns |
| **`@relation`, foreign key** | A link between tables. **Named relations** (`"AssignmentEmployee"`) are needed when two links point to the same table. |
| **onDelete Cascade / Restrict / SetNull** | What happens to children when the parent is deleted |
| **Migration** | A versioned SQL file that changes the DB structure; `migrate dev` creates one, `migrate deploy` applies pending ones |
| **Prisma Client / `prisma generate`** | The auto-generated JS library matching your schema |
| **Driver adapter (`PrismaPg`)** | Prisma 7 talks to Postgres through the normal `pg` driver |
| **`findUnique` vs `findFirst`** | `findUnique` only on unique fields; `findFirst` on any filter |
| **`select` vs `include`** | `select` = only these fields; `include` = all fields + these relations |
| **`groupBy` / `_count`** | SQL `GROUP BY ... COUNT(*)`, e.g. bookings per slot |
| **`upsert`** | Update if it exists, else create |
| **`createMany` / `updateMany`** | Bulk operations (return a count, not rows) |
| **`skip` / `take` (pagination)** | `skip = (page-1) * limit`, `take = limit` |
| **`mode: "insensitive"`** | Case-insensitive search (Postgres `ILIKE`) |
| **Transaction / `$transaction`** | All the steps succeed together or none do (rollback). Array form = a batch of queries; **interactive** form `async (tx) => {...}` = your own logic between queries. |
| **`$queryRaw` tagged template** | Raw SQL written as `` tx.$queryRaw`... ${value}` ``; values become **parameters**, which makes it safe from SQL injection |
| **`SELECT ... FOR UPDATE` (row lock)** | Locks the row until the transaction ends; other transactions that want it **wait**. Prevents two people grabbing the last slot. |
| **Race condition** | A bug where the result depends on which of two simultaneous requests runs first |
| **Deadlock** | Two transactions each waiting for the other's lock; avoided by locking in a fixed (sorted) order |
| **Optimistic concurrency** | `updateMany({ where: { id, status: oldStatus } })`; if 0 rows changed, someone else got there first → 409 |
| **CHECK constraint** | A DB rule on a row, e.g. `capacity > 0` |
| **Partial unique index** | Unique only for rows matching a WHERE, e.g. one CONFIRMED booking per parcel |
| **EXCLUDE USING gist / `tsrange` / `&&` / btree_gist** | A Postgres constraint: no two rows may have **overlapping** time ranges for the same agency and date |
| **Error codes** | Prisma `P2002` unique violation, `P2003` foreign key, `P2025` not found, `P2034` transaction conflict; Postgres `23505` unique, `23P01` exclusion |
| **Denormalisation / snapshot** | `Booking` copies the slot's date and times so history stays correct even if the slot changes |
| **Seed** | A script that inserts starting data |

### Frontend / React
| Keyword | Meaning |
|---|---|
| **SPA** | Single-Page Application: one HTML page; React swaps screens without reloading |
| **Vite / dev server / proxy / build** | The fast bundler; `npm run dev` serves with hot reload; `npm run build` makes `dist/` |
| **JSX** | HTML-like syntax inside JS (`<ParcelCard parcel={p} />`) |
| **Component / props** | A function returning JSX; props are its inputs |
| **`useState`** | Component memory; calling the setter re-renders |
| **`useEffect` + cleanup** | Run side effects (API calls) after render. The returned function runs on unmount or re-run; the code uses a `cancelled` flag there to ignore late responses. |
| **`useCallback` / `useMemo`** | Remember a function or value between renders so it doesn't change identity every time |
| **`useRef`** | A mutable box that survives renders without causing re-render (the Google button keeps callbacks in refs) |
| **Context / Provider / `useContext`** | Share a value with all descendants without passing props down (auth, location, agency) |
| **Custom hook** | Your own `useXxx` function combining hooks (`useApiData`, `useAuth`) |
| **React Router: `Routes`/`Route`/`Outlet`/`Navigate`/index route/`/*`** | URL → component mapping; `Outlet` = "render the matched child here"; `Navigate` = redirect; `index` = default child; `/*` = nested routes inside |
| **`useParams` / `useSearchParams` / `useNavigate` / `location.state`** | Read `:id` from the URL; read or write `?query`; navigate in code; pass hidden data between pages (e.g. "Delivery slot booked." notice) |
| **Route guard / protected route** | A component that redirects if you're not allowed |
| **`lazy` + `Suspense` / code splitting** | Load a component's code only when needed (MapPicker + Leaflet) |
| **`localStorage` vs `sessionStorage`** | Permanent per browser vs cleared when the tab closes |
| **`StrictMode`** | In development React runs effects twice to expose bugs (why every effect handles cleanup) |
| **Debounce** | Wait (300 ms) after typing stops before calling the API (serving-agency lookup) |
| **Throttle / queue** | At most one request per X ms (Nominatim) |
| **Controlled input** | `<input value={state} onChange={...}>`, so React state is the source of truth |
| **ESLint** | Static code checker (currently misconfigured, see bugs) |

---

## 10. Bugs and risks

Severity: 🔴 fix soon · 🟠 real but limited impact · 🟡 small or cleanup.

| # | Sev | Problem | Where | Why it matters | How to fix |
|---|---|---|---|---|---|
| **R1** | 🔴 | Local `.env` `DATABASE_URL` points to the **production** Render DB (from your notes) | `courier-backend/.env` | `seed:demo`, experiments or future integration tests would write demo data into production | Keep a separate `.env.production` (or Render env vars only); make local `.env` point at Docker `localhost:5433` |
| **B1** | 🔴 | Agency staff (workers, dispatchers, agency admins) can call **customer** endpoints | [consignment.routes.js](courier-backend/src/routes/consignment.routes.js), [delivery.routes.js](courier-backend/src/routes/delivery.routes.js) use only `authorizeRoles("CUSTOMER")` | Staff have platform role CUSTOMER, so a worker's token can `POST /api/consignments` and `POST /api/delivery/bookings`. Support routes already block this with `customerOnly`. | Move `customerOnly` into `role.middleware.js` as `requireCustomerAccount` and use it on every customer route |
| **B2** | 🟠 | Deactivating a worker leaves their parcels assigned to them | `updateEmployeeStatus` in [agency.controller.js](courier-backend/src/controllers/agency.controller.js) | Those parcels sit with someone who can't log in, and the overview's "unassigned" count doesn't show them | In a transaction, also set their active `DeliveryAssignment`s to `isActive:false` (or refuse with 409 and list the parcels) |
| **B3** | 🟠 | Rate limiter uses `req.ip` but `app.set("trust proxy", 1)` is never set | [publicTrackingRateLimit.js](courier-backend/src/middleware/publicTrackingRateLimit.js), [app.js](courier-backend/src/app.js) | Behind Render's proxy, `req.ip` is likely the proxy's address, so **all users share one 40-per-15-minutes bucket**. It's also in-memory: it resets on restart and isn't shared between instances. | Add `app.set("trust proxy", 1)`; later use `express-rate-limit` (a Redis store if you scale) |
| **B4** | 🟠 | No rate limit on login or register | [auth.routes.js](courier-backend/src/routes/auth.routes.js) | Password brute-forcing and signup spam | `express-rate-limit` on `/api/auth/*` (e.g. 10 per 15 min per IP + per email) |
| **B5** | 🟠 | **Timezone mismatch.** The backend's "today" is the **UTC** date; the frontend sends the browser's **local** (IST) date | `dateOnly` in [shared.js](courier-backend/src/controllers/delivery/shared.js), booking past-slot checks, `todayUtc` in admin.controller | From 00:00 to 05:29 IST the server still thinks it's yesterday: yesterday's slots can still be booked and the "overdue" counts are off by a day | Pick one business timezone (`Asia/Kolkata`) and compute "today" with `Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kolkata"})` in one helper used everywhere |
| **B6** | 🟠 | A user with **two or more** active agency memberships gets a token with no agency, so the frontend treats them as a customer | `login` / `google` in auth.routes.js | Comment says "must select an agency separately" but no endpoint exists | Add `POST /api/auth/select-agency {agencyId}` that re-issues the JWT, plus a picker screen |
| **B7** | 🟠 | `POST /api/test` is public and `console.log`s the request body | [test.routes.js](courier-backend/src/routes/test.routes.js) | Anyone can hit it in production; if someone posts a password it ends up in logs | Delete it, or mount it only when `NODE_ENV !== "production"`. Same for `/auth/admin-test`. |
| **B8** | 🟠 | `eslint.config.js` is an **empty file** | [frontend/eslint.config.js](frontend/eslint.config.js) | `npm run lint` checks nothing and fails with "rule react-hooks/exhaustive-deps not found" | Restore the default Vite React config (js.configs.recommended + react-hooks + react-refresh) |
| **B9** | 🟡 | Slot overlap constraint also counts **inactive** slots | migration `20261118110000_delivery_workflow` (`DeliverySlot_no_overlap`) | You can't create a new 09–12 slot if a deactivated 09–12 slot exists, yet the error says "An active slot already overlaps" | New migration: re-create the constraint with `WHERE ("isActive")`, or reword the message |
| **B10** | 🟡 | Slot utilisation can exceed 100% | `getAgencyReports` in [overview.controller.js](courier-backend/src/controllers/delivery/overview.controller.js) | `capacity` sums only active slots but `booked` counts bookings on all slots | Count bookings only where `slot.isActive` |
| **B11** | 🟡 | "Max 10 tickets/day" is check-then-insert | `createCustomerTicket` | Two parallel requests can both pass the count | Lock the user row (`FOR UPDATE`) first, or accept it as minor |
| **B12** | 🟡 | `errorHandler` turns Prisma `P2025` (not found) into 500 | [errorHandler.js](courier-backend/src/middleware/errorHandler.js) | Wrong status for a normal condition | Map `P2025` → 404, `P2003` → 400 |
| **B13** | 🟡 | `listAllConsignments`: `flag` silently overrides `status` | admin.controller.js | Confusing filter results | Reject the combination, or merge with `AND` |
| **B14** | 🟡 | No upper limit on password length | register, createEmployee, createAgency | bcrypt only uses the first 72 bytes; very long inputs waste CPU | Require `password.length <= 72` |
| **B15** | 🟡 | Several list endpoints aren't paginated | `GET /api/consignments`, `/delivery/agency/bookings`, `/agency/assignments`, `/agency/delivery-attempts`, `/bookings` | They get slow as data grows | Reuse the `paging()` helper from admin.controller |
| **B16** | 🟡 | Old unused generated client folder | `courier-backend/src/generated/prisma/` | Confusing; double size | Delete it (it's gitignored, so this is local only) |
| **B17** | 🟡 | `/auth/me` returns only the token payload, not name/email | auth.routes.js | Name shown after reload comes from storage, so it can be stale | Load the user from the DB in `/me` |
| **B18** | 🟡 | JWT kept in `localStorage` | session.js | Any XSS can read it | Acceptable for a student project; the "pro" answer is an httpOnly cookie + CSRF protection, or short-lived access + refresh tokens |

**Feature gaps (not bugs, but users will notice):**
- **Customers can't cancel a parcel** themselves, only its slot.
- **Tracking needs login.** It only exists at `/customer/track`, although the API is public. A receiver without an account can't use it, and the landing page has no tracking box.
- **No notifications** (email or SMS) when status changes, a slot passes, or an agency is deactivated.
- **When an agency is deactivated**, its customers' open parcels just stop moving.
- **No "forgot password"** flow, no email verification for password signups, and the customer can't edit their profile or phone.
- **No live updates.** Pages refresh only on reload or after an action; nothing polls or uses websockets.

---

## 11. Improvements

| Area | Improvement | How |
|---|---|---|
| Structure | Move auth logic out of `auth.routes.js` into `controllers/auth.controller.js` | Every other route file only wires; auth is the odd one out. Also extract a `issueToken(user, activeMemberships)` helper, since `login` and `google` duplicate ~20 lines. |
| Structure | One shared `isUuid`, `paging`, `isNonEmptyString` | They're re-declared in consignment.controller, admin.controller and support.controller; import them from `delivery/shared.js` (or move that file to `src/utils/`) |
| Structure | One error style | Replace the `{ error: "..." }` + if-chain in bookings.controller with `fail(status, message)` (halves the file) |
| Validation | Use a schema validator | **zod** (or joi): `const schema = z.object({...}); schema.parse(req.body)`. It replaces the hand-written `typeof` checks and gives consistent 400 messages. |
| Security | Add `helmet()` | Sets safe HTTP headers in one line |
| Security | Rate limit `/api/auth/*`, set `trust proxy` | See B3/B4 |
| Security | Stricter customer guard | See B1 |
| Logging | Use a logger (pino / morgan) | Request logs with an id; avoid `console.error(error)` dumping objects |
| Dates | One timezone helper | See B5 |
| Frontend | Code-split per role | `const AdminDashboard = lazy(() => import("./pages/AdminDashboard"))` in App.jsx: the bundle is 510 kB and Vite warns. A customer then never downloads admin code. |
| Frontend | Delete the 21 dead files | See §13 (~5,000 lines) |
| Frontend | Public tracking page | Add `/track` in App.jsx outside `ProtectedRoute`, reusing `Tracking.jsx` with a public shell; link it from Landing |
| Frontend | Data fetching library | **TanStack Query** would replace `useApiData` with caching, background refetch and retries. Optional; `useApiData` is fine for now. |
| Frontend | A Toast system | `context/ToastContext.jsx` exists but isn't used. Wire it into `main.jsx` and use it for "Slot booked" messages instead of `location.state.notice`. |
| DB | Index for search | `contains` + `insensitive` searches can't use normal indexes; add a `pg_trgm` GIN index on `trackingNumber`, `receiverName` if search gets slow |
| Ops | CI | A GitHub Action running `npm test` (backend) and `npm run lint && npm run build` (frontend) on each push |
| Docs | Keep API.md in sync | Or generate it from this guide's §4.5 table |

---

## 12. Tests you should add

Current state: **9 unit tests on helpers only**. Here's what's missing, in priority order.

### 12.1 Backend integration tests (most valuable)
**Tools:** `supertest` (call the Express `app` without a real server) + a **separate test database** (a second Docker DB, e.g. `courier_test`, with `DATABASE_URL` overridden in the test script, **never** the Render DB).

```js
import request from "supertest";
import app from "../src/app.js";
test("customer cannot see another customer's parcel", async () => {
  const res = await request(app).get(`/api/consignments/${otherParcelId}`).set("Authorization", `Bearer ${customerAToken}`);
  assert.equal(res.status, 404);
});
```

| Area | Tests |
|---|---|
| **Auth** | register → 201; duplicate email → 409; short password → 400; login wrong password → 401 with the **same** message as unknown email; deactivated user → 403; agency deactivated → 403 message; token for a deleted user → 401 on the next request; expired or tampered JWT → 401 |
| **Middleware** | no header → 401; customer on `/api/admin/*` → 403; dispatcher on `POST /agency/delivery-slots` → 403; worker of agency A can't read agency B's data (404) |
| **B1 regression** | worker token on `POST /api/consignments` → 403 (after you fix it) |
| **Consignments** | invalid phone/PIN/weight → 400; agency doesn't serve the PIN → 422; tracking returns no phone or address; 41st tracking call → 429 |
| **Bookings (core)** | book → 201; second booking same parcel → 409; slot full → 409; past slot → 422; reschedule to same slot → 400; cancel when OUT_FOR_DELIVERY → 409; **concurrency:** fire 5 `POST /bookings` at a capacity-1 slot with `Promise.all` → exactly 1 succeeds |
| **Slots** | overlapping slot → 409; start ≥ end → 400; reduce capacity below bookings → 409; change time with bookings → 409 |
| **State machine** | agency can't set DELIVERED → 403; invalid jump CREATED → IN_TRANSIT → 400; worker not assigned → 404; SUCCESSFUL attempt → parcel DELIVERED + booking COMPLETED + assignment inactive; FAILED without reason → 400 |
| **Assignments** | assign an inactive worker → 422; reassign closes the old assignment |
| **Admin** | delete agency with parcels → 409; customer soft delete wipes email and keeps parcels; audit row is written in the same transaction |
| **Support** | parcel ticket is routed to the parcel's agency even if the client sends another `agencyId`; 11th ticket/day → 429; platform admin replying to an agency ticket → 403 |

### 12.2 Backend unit tests (cheap, add more)
`getAppRole`-style pure functions: `checkAccountAccess` with a mocked prisma; `parseSlotFields`; `parseAgencyProfile`; `statusData` in support; `deliveryState` and `groupDeliveries` on the frontend.

### 12.3 Frontend tests
**Tools:** **Vitest** + **React Testing Library** (+ `msw` to fake the API).
- `roles.js`: every role combination → the right home path.
- `guards.jsx`: logged out → redirected to `/login`; worker visiting `/admin` → sent to `/worker`.
- `api.js`: a 401 calls the unauthorized handler; a network error → status 0 message.
- `useApiData`: changing `key` hides stale data; unmount doesn't set state.
- `utils/delivery.js` `deliveryState`: each kind (out / failed / late / today / scheduled / noslot).
- Login page: shows the server error message; disables the button while submitting.

### 12.4 End-to-end (later)
**Playwright**: signup → book parcel → pick slot → agency confirms and assigns → worker delivers → customer sees "Delivered". One test like this catches most wiring bugs.

---

## 13. Dead code

These frontend files are **never imported** (checked by walking every `import` starting from `main.jsx`; `MapPicker` is loaded lazily, so it **is** used). They're leftovers from the earlier prototype and use **fake data** from `mockData.js`:

```
frontend/src/pages/customer/CustomerPortal.jsx   (1,825 lines)
frontend/src/pages/agent/AgentPortal.jsx         (905)
frontend/src/pages/admin/AdminPortal.jsx         (859)
frontend/src/data/mockData.js                    (579)
frontend/src/services/delivery.service.js        (316)
frontend/src/services/auth.service.js            (114)
frontend/src/components/Sidebar.jsx, Header.jsx, DeliveryCard.jsx, TrackingTimeline.jsx,
    StatCard.jsx, EmptyState.jsx, Modal.jsx, LoadingSpinner.jsx
frontend/src/layouts/AppLayout.jsx, AdminLayout.jsx, CustomerLayout.jsx, WorkerLayout.jsx
frontend/src/context/AuthContext.jsx   (old duplicate; the live one is src/auth/AuthContext.jsx)
frontend/src/context/ThemeContext.jsx, ToastContext.jsx
```

Two `AuthContext.jsx` files are a trap: the live one is **`src/auth/AuthContext.jsx`**. Deleting the dead files makes the project much easier to explain in a viva or interview.

---

## 14. Health check results

Run on 1 Dec 2026, nothing changed in the code:

| Check | Result |
|---|---|
| `courier-backend: npm test` | ✅ 9/9 pass (helpers only) |
| `frontend: npm run build` | ✅ builds; ⚠️ main bundle 510 kB (> 500 kB warning) |
| `frontend: npm run lint` | ❌ ESLint config file is empty → "rule react-hooks/exhaustive-deps not found" (B8) |
| `git status` | clean (only this guide is new and untracked) |

---

## 15. Pending deploy steps

From your earlier notes, still to do for Render:
1. Production must run `npm run db:migrate` + `npm run prisma:generate` for each new migration (including `20261129120331_platform_admin` and `20261129134714_customer_care`).
2. Create the production platform admin: set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in Render's environment, then run `node prisma/seed.js` once.
3. Stop the local `.env` from pointing at the production DB (R1).
4. Set `FRONTEND_URL` on Render to the deployed frontend origin(s), and `VITE_API_BASE_URL` on the frontend host to the backend's `/api` URL.
5. Add `app.set("trust proxy", 1)` before relying on the tracking rate limit in production (B3).
