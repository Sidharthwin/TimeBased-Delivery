# Database Design and Data Plan

> **Project:** India Post Smart Delivery / Multi-Agency Courier Delivery Slot Platform  
> **Database:** PostgreSQL (`courier_platform`)  
> **ORM and migrations:** Prisma ORM  
> **Status:** MVP implementation design

## 1. Purpose and design decisions

The database supports one application used by multiple courier agencies. Each agency's operational data is logically isolated while shared identity and platform-level administration are handled centrally.

The MVP follows these decisions:

- Use one PostgreSQL database named `courier_platform`.
- Use Prisma as the single schema and migration source of truth. Define models in `schema.prisma`; generate and commit Prisma migrations. Do not maintain a separate hand-written schema as a competing source of truth.
- Use one common authentication system for customers, platform administrators, agency administrators, dispatchers and delivery workers. Authorization is role-based.
- A **Platform Admin** registers agencies. Agencies do not self-register in this MVP.
- Agency-specific roles are stored in agency membership records. A user may have more than one agency membership if required; each membership has one role per agency.
- Every tenant-owned record carries an `agency_id`. Backend queries must scope records to the agency established by verified authentication and membership.
- Preserve booking and delivery-attempt history. Do not delete operational history when a booking is cancelled or rescheduled.
- Keep the schema small enough to implement and test within the project timeline. Optional tables are included only when their feature is implemented.

## 2. Database and Prisma workflow

### Local development

Create a local PostgreSQL database named `courier_platform` and configure the backend's environment:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/courier_platform"
```

Keep the real `.env` file out of Git. Commit an `.env.example` containing placeholders only.

Recommended Prisma workflow:

1. Define or update models in `prisma/schema.prisma`.
2. Create a migration during development with `npx prisma migrate dev --name descriptive_change`.
3. Generate Prisma Client as required by the project's Prisma version and scripts.
4. Commit both `schema.prisma` and the generated `prisma/migrations/` directory.
5. For deployment, configure the hosted PostgreSQL connection string in the backend host's environment and run `npx prisma migrate deploy`.

Use a Prisma version-matched PostgreSQL driver adapter if required by the installed Prisma version. Reuse a single Prisma Client instance in the running backend rather than creating one per request. Use the provider's appropriate pooled/runtime and direct/migration connection URLs where applicable.

The deployed backend connects to the hosted PostgreSQL database. The frontend must call the backend API; it must never connect directly to PostgreSQL or receive `DATABASE_URL`.

## 3. Authentication, roles and agency onboarding

All account types use the same `USER` identity and login endpoints. The authenticated user's permissions determine which API routes and dashboard features are available.

| Role | Scope and permissions |
|---|---|
| `PLATFORM_ADMIN` | Platform-wide access to register, activate, suspend and view courier agencies; not automatically an agency operator |
| `AGENCY_ADMIN` | Manage users, service areas, consignments, slots and operations for their agency |
| `DISPATCHER` | Manage consignments, slots, bookings and delivery assignments within their agency |
| `DELIVERY_WORKER` | View assigned deliveries and record delivery attempts within their agency |
| `CUSTOMER` | View their own permitted consignment information and manage their own booking |

Recommended onboarding flow:

1. Platform Admin signs in.
2. Platform Admin creates a `COURIER_AGENCY` record and invites/creates its first Agency Admin.
3. The new Agency Admin signs in through the same login system and manages that agency.
4. Agency staff are added to the agency through membership records.
5. Customers register/sign in through the same authentication system.

Implementation note: store a global platform role on `USER` (for example `platformRole`, nullable when the user is not a platform administrator) and store agency-specific roles in `AGENCY_USER`. Do not put one agency role directly on `USER`, because a user may belong to multiple agencies. A customer account does not need an agency membership merely to book or view their own consignment.

## 4. Core entities and MVP scope

| Entity | MVP? | Purpose |
|---|---:|---|
| `COURIER_AGENCY` | Yes | Registered courier companies / tenants |
| `USER` | Yes | Shared login identity and user profile |
| `AGENCY_USER` | Yes | Agency membership and agency-specific role |
| `ADDRESS` | Yes | Sender, recipient and delivery addresses, with controlled access |
| `SERVICE_AREA` | Yes | Area or pincode served by an agency |
| `CONSIGNMENT` | Yes | Parcel/article and its lifecycle |
| `DELIVERY_SLOT` | Yes | Date/time window, service area and capacity |
| `SLOT_BOOKING` | Yes | Reservation, cancellation and rescheduling history |
| `DELIVERY_ATTEMPT` | Yes | Worker attempt and delivery outcome |
| `POSTAL_WORKER` | Optional | Use only if worker-specific operational fields are needed beyond `USER` and `AGENCY_USER` |
| `SLOT_RECOMMENDATION` | Optional | Persist recommendation snapshots for explanation/model traceability |
| `NOTIFICATION` | Optional | Persist in-app/email/SMS notification status if notifications are implemented |

For the MVP, a delivery worker can be represented by a `USER` with the `DELIVERY_WORKER` agency role. Add `POSTAL_WORKER` only if employee code, shift, vehicle or other worker-only attributes are genuinely needed. Do not duplicate identity fields between `USER` and `POSTAL_WORKER`.

## 5. Relationships

```text
USER ──< AGENCY_USER >── COURIER_AGENCY
                              │
             ┌────────────────┼─────────────────┐
             │                │                 │
        SERVICE_AREA      CONSIGNMENT      DELIVERY_SLOT
                              │                 │
                              ├──< SLOT_BOOKING >──┘
                              │
                              ├──< DELIVERY_ATTEMPT
                              │
                              └──< SLOT_RECOMMENDATION >── DELIVERY_SLOT

USER ──< ADDRESS (address owner, where applicable)
CONSIGNMENT ──> ADDRESS (sender and recipient address references)
```

A consignment may have multiple booking records over time. Only one booking should be active for a consignment at a time. A delivery slot can have multiple bookings up to its configured capacity. A consignment can have multiple delivery attempts and recommendation snapshots.

## 6. Entity fields

The names below are logical fields. Use idiomatic Prisma model and field names (for example `CourierAgency`, `agencyId`, `createdAt`) and map to snake_case database names with `@map` / `@@map` if desired.

### `COURIER_AGENCY`

- `id` primary key
- `name`
- `code` unique, stable agency identifier
- `contactEmail`, `contactPhone`
- `status` (for example `ACTIVE`, `SUSPENDED`)
- `createdAt`, `updatedAt`

### `USER`

- `id` primary key
- `name`
- `email` unique and normalized before storage
- `passwordHash` (never store a plaintext password)
- `platformRole` nullable; at minimum supports `PLATFORM_ADMIN`
- `status` (for example `ACTIVE`, `DISABLED`)
- `createdAt`, `updatedAt`

### `AGENCY_USER`

- `id` primary key
- `agencyId` foreign key
- `userId` foreign key
- `role` (`AGENCY_ADMIN`, `DISPATCHER`, `DELIVERY_WORKER`)
- `createdAt`, `updatedAt`
- Unique constraint on `(agencyId, userId)`

### `ADDRESS`

- `id` primary key
- `userId` nullable foreign key when the address is saved to a user account
- `addressLine1`, `addressLine2` nullable
- `city`, `state`, `pincode`
- Optional `landmark` and contact fields only if required for delivery
- `createdAt`, `updatedAt`

Restrict address access to the customer who owns it and authorized staff handling the relevant consignment. Avoid copying addresses into logs or exposing them in broad list endpoints. If the project later needs agency-owned imported addresses, define that ownership explicitly rather than treating every address as public/shared.

### `SERVICE_AREA`

- `id` primary key
- `agencyId` foreign key
- `name`
- `pincode` or other service-area identifier
- `status`
- Unique constraint such as `(agencyId, pincode)` if one agency should have only one record per pincode

### `CONSIGNMENT`

- `id` primary key
- `agencyId` foreign key
- `trackingNumber`
- `senderAddressId`, `recipientAddressId` foreign keys
- `customerUserId` nullable foreign key, where a customer account is associated with the consignment
- `serviceAreaId` foreign key
- `articleType`
- `status` (for example `CREATED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED`)
- `createdAt`, `updatedAt`
- Unique constraint on `(agencyId, trackingNumber)` unless tracking numbers are guaranteed globally unique

### `DELIVERY_SLOT`

- `id` primary key
- `agencyId` foreign key
- `serviceAreaId` foreign key
- `slotDate` (date)
- `startTime`, `endTime` (time or consistently modelled timestamps)
- `capacity` positive integer
- `status` (for example `OPEN`, `CLOSED`, `CANCELLED`)
- `createdAt`, `updatedAt`

The slot's service area must belong to the same agency as the slot. Add a database check that `capacity > 0` and that the end is later than the start. Define timezone handling consistently; store the service's local date/time meaning explicitly and avoid mixing local timestamps and UTC timestamps without conversion rules.

### `SLOT_BOOKING`

- `id` primary key
- `agencyId` foreign key
- `consignmentId` foreign key
- `slotId` foreign key
- `customerUserId` nullable foreign key if staff can book on a customer's behalf
- `status` (for example `CONFIRMED`, `CANCELLED`, `COMPLETED`, `EXPIRED`)
- `bookedAt`, `cancelledAt` nullable
- `createdAt`, `updatedAt`

Keep old booking rows when a customer reschedules or cancels. A reschedule should cancel/close the previous booking and create a new booking in one transaction. Define the capacity-consuming statuses explicitly; normally only `CONFIRMED` consumes capacity. Enforce at most one active booking per consignment using a suitable partial unique index in a SQL migration if the chosen database/provider supports it. Prisma schema declarations may not express every partial-index rule, so document and keep such SQL in the migration.

### `DELIVERY_ATTEMPT`

- `id` primary key
- `agencyId` foreign key
- `consignmentId` foreign key
- `workerUserId` nullable foreign key
- `attemptedAt`
- `outcome` (for example `DELIVERED`, `RECIPIENT_UNAVAILABLE`, `ADDRESS_ISSUE`, `OTHER`)
- Optional `notes`, with length and privacy controls
- `createdAt`

An attempt is an immutable operational event. Corrections should be auditable rather than silently overwriting historical outcomes.

### Optional entities

`SLOT_RECOMMENDATION`: `id`, `agencyId`, `consignmentId`, `slotId`, `score`, `reason`, `modelVersion`, `createdAt`. Store the candidate score and model version for traceability. A recommendation is not a booking and must not reserve capacity.

`NOTIFICATION`: `id`, `userId`, optional `consignmentId`, `channel`, `status`, `sentAt`, `createdAt`. Add only when the notification workflow is implemented.

## 7. Tenant isolation and relational integrity

Prisma does not automatically isolate tenants. The backend must derive the active `agencyId` from the authenticated user's verified membership; never trust an `agencyId` supplied by the browser as authorization.

Unsafe:

```ts
const consignments = await prisma.consignment.findMany({
  where: { status: "IN_TRANSIT" },
});
```

Safe:

```ts
const consignments = await prisma.consignment.findMany({
  where: {
    agencyId: authenticatedAgencyId,
    status: "IN_TRANSIT",
  },
});
```

Apply the same tenant scope to reads, updates, deletes, counts, exports, slot discovery, bookings and delivery attempts. Customers must additionally be scoped to their own `customerUserId` / booking ownership. Platform Admin routes should be separate and explicitly platform-scoped.

**Prevent cross-agency relationships, not just cross-agency reads.** For example, a booking must not connect an Agency A consignment to an Agency B slot. Where practical, enforce this with composite unique keys and composite foreign keys that include `agencyId` (for example, reference `(agencyId, id)` on tenant-owned parent records). Prisma can model many composite relations; if a required database constraint is not expressible in the selected Prisma version, add it in a reviewed SQL migration and test it. At minimum, validate agency ownership in the service layer before writes.

Use PostgreSQL Row-Level Security only as an additional defence if the team has time to implement and test connection-scoped tenant context correctly. It does not replace authorization checks in the API.

## 8. Constraints and indexes

Implement and test:

- Primary keys and foreign keys for all relationships.
- Unique `COURIER_AGENCY.code`.
- Unique normalized `USER.email`.
- Unique `(AGENCY_USER.agencyId, AGENCY_USER.userId)`.
- Unique `(CONSIGNMENT.agencyId, CONSIGNMENT.trackingNumber)`.
- Appropriate uniqueness for service-area identifiers within an agency.
- Positive slot capacity and valid slot time range checks.
- Same-agency relationships between service areas, consignments, slots, bookings, attempts and recommendations.
- Appropriate delete behavior. Prefer restricting deletion of agencies and operational parents with history; use status/soft deactivation instead of cascading away business records.

Useful indexes:

- `CONSIGNMENT(agencyId, status)`
- `CONSIGNMENT(agencyId, trackingNumber)` (the unique constraint can provide this index)
- `DELIVERY_SLOT(agencyId, serviceAreaId, slotDate, status)`
- `SLOT_BOOKING(agencyId, slotId, status)`
- `SLOT_BOOKING(agencyId, consignmentId, status)`
- `DELIVERY_ATTEMPT(agencyId, consignmentId, attemptedAt)`
- `AGENCY_USER(userId)` for membership lookup

Add indexes based on actual query patterns; avoid indexing every column by default.

## 9. Slot capacity and concurrency

Calculate availability from confirmed bookings:

```text
available_capacity = slot.capacity - count(bookings where status = CONFIRMED)
```

Do not store an independently editable `availableCapacity` field for the MVP. The booking flow must be concurrency-safe; a simple read-then-insert without a transaction can overbook when two requests arrive together.

Recommended booking operation:

1. Start a Prisma interactive transaction.
2. Lock the target `DELIVERY_SLOT` row using parameterized `SELECT ... FOR UPDATE` (or use a correctly implemented serializable transaction with conflict handling).
3. Verify the slot is open, belongs to the authenticated agency and is eligible for the consignment/service area.
4. Count capacity-consuming bookings while holding the lock.
5. Reject the request if capacity is exhausted.
6. Create the booking and update/cancel any previous active booking if this is a reschedule.
7. Commit the transaction.

Use parameterized raw SQL for the row lock; never interpolate untrusted values into SQL. Test two or more simultaneous requests competing for the final slot place. The number of confirmed bookings must never exceed capacity.

## 10. Seed and data collection plan

Seed reproducible fictional demo data for:

- One Platform Admin.
- Two demo courier agencies.
- One Agency Admin per agency.
- At least one dispatcher and delivery worker.
- Customer accounts.
- Multiple service areas/pincodes for each agency.
- Consignments in different lifecycle states.
- Delivery slots with different dates, windows and capacities.
- Confirmed, cancelled and completed booking examples.
- Delivery attempts with different outcomes.

Use fictional names, emails, phone numbers and addresses. Keep demo credentials in local/private setup instructions; do not commit production credentials or real customer information.

The hosted database will not automatically receive courier-company operational data. Data enters through the application and authorized imports:

1. Platform Admin registers agencies; Agency Admin configures service areas and staff.
2. Agency staff create consignments and delivery slots through authenticated APIs.
3. Customers create accounts and book eligible slots.
4. Workers record delivery attempts and outcomes.
5. For the demo, import only authorized CSV data after validating required fields, duplicate tracking numbers, dates, statuses and agency ownership.
6. Integrate external courier APIs only when the provider grants access and the integration is implemented and tested.

Do not imply that the prototype is connected to live India Post, DTDC or Blue Dart systems unless that integration actually exists.

## 11. ML dataset planning

A suitable initial prediction target is:

**For a consignment and a candidate delivery slot, estimate the probability that the first delivery attempt will succeed.**

Potential features, only when available at recommendation time:

- Day of week and candidate time window.
- Lead time between booking/recommendation and planned delivery.
- Slot utilization at the time the recommendation is generated.
- Service area or pincode, encoded appropriately.
- Article type.
- Previous attempt count known at recommendation time.
- Recipient's stated time preference, if collected.
- Historical area/time-window success aggregates computed only from earlier records.

Do not use the eventual delivery outcome, future attempt details, or any other information unavailable at prediction time as a feature. Record the prediction timestamp and model version if recommendations are persisted. Split evaluation data by time or a suitable grouping to approximate future use. Label synthetic data clearly; synthetic-only model scores are not evidence of real-world performance. If representative labelled data is unavailable, use an explainable rules-based ranking as the MVP fallback and describe the model's limitations honestly.

## 12. Security, privacy and operational rules

- Hash passwords with a suitable password-hashing algorithm; never store plaintext passwords.
- Validate request bodies and path parameters at the API boundary.
- Use Prisma's parameterized query APIs; parameterize raw SQL.
- Do not expose database credentials, JWT secrets or predictor credentials to the frontend.
- Do not log passwords, tokens, full addresses or unnecessary personal data.
- Restrict recipient address and contact access to the customer and staff who need it for the delivery.
- Use HTTPS and secure cookie/token handling appropriate to the chosen authentication design.
- Use separate development and production databases. Store production connection strings in the backend hosting environment, not in Git.
- Apply production migrations with `prisma migrate deploy`; do not use `migrate dev` against production.

## 13. Database acceptance checklist

- [ ] A fresh local PostgreSQL database named `courier_platform` can be created from committed Prisma migrations.
- [ ] Prisma Client connects successfully using the project's configured PostgreSQL adapter/version.
- [ ] Seed process creates two agencies and the required fictional demo users and records.
- [ ] One common login flow supports all roles; permissions are checked server-side.
- [ ] Platform Admin can register agencies; non-platform users cannot.
- [ ] Agency A cannot read or modify Agency B's tenant-owned records.
- [ ] A customer cannot read another customer's private consignment or address.
- [ ] Cross-agency booking/slot/service-area relationships are rejected.
- [ ] Invalid foreign keys, duplicate tracking numbers and invalid slot capacity/time ranges are rejected.
- [ ] Available capacity is derived consistently from active confirmed bookings.
- [ ] Concurrent booking requests cannot exceed slot capacity.
- [ ] Rescheduling and cancellation preserve booking history.
- [ ] Delivery attempts remain available as historical records.
- [ ] Synthetic data and its limitations are documented.
- [ ] Hosted deployment applies committed migrations and keeps secrets out of the frontend and repository.
