import bcrypt from "bcrypt";
import prisma from "../config/database.js";
import { recordAudit } from "../services/audit.js";
import { bookingView, dateOnly, dayBounds, fail, isUuid, sendControllerError } from "./delivery/shared.js";

// Platform admin API (mounted at /api/admin, PLATFORM_ADMIN only).
// Nothing here destroys history: agencies with parcels can only be deactivated
// and customers are soft-deleted (personal details wiped, records kept).

const TERMINAL = ["DELIVERED", "CANCELLED"];
const CONSIGNMENT_STATUSES = ["CREATED", "CONFIRMED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "FAILED_DELIVERY"];
const todayUtc = () => dateOnly(new Date().toISOString().slice(0, 10), { allowPast: true });
const activeBooking = { where: { status: { in: ["CONFIRMED", "COMPLETED"] } }, orderBy: { bookedAt: "desc" }, take: 1 };
const withActiveBooking = ({ bookings, ...rest }) => ({ ...rest, activeBooking: bookings?.[0] ? bookingView(bookings[0]) : null });

function paging(query, defaultLimit = 20) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) fail(400, "page must be 1 or more and limit between 1 and 100");
  return { page, limit, skip: (page - 1) * limit };
}
const pagination = ({ page, limit }, total) => ({ page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
const searchText = (q) => (typeof q === "string" ? q.trim().slice(0, 100) : "");

// ---- Agency profile validation -------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s-]{7,20}$/;

function optionalText(body, key, max, test, message) {
  if (!Object.prototype.hasOwnProperty.call(body, key)) return undefined;
  const value = body[key];
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > max || (test && !test(value.trim()))) fail(400, message);
  return value.trim();
}

function parseAgencyProfile(body = {}, { requireName = false } = {}) {
  const fields = {};
  if (requireName || Object.prototype.hasOwnProperty.call(body, "name")) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) fail(400, "Agency name is required (up to 120 characters)");
    fields.name = body.name.trim();
  }
  const add = (key, value) => { if (value !== undefined) fields[key] = value; };
  add("description", optionalText(body, "description", 500, null, "Description can be up to 500 characters"));
  add("contactEmail", optionalText(body, "contactEmail", 200, (v) => EMAIL_RE.test(v), "Contact email must be a valid email address"));
  add("contactPhone", optionalText(body, "contactPhone", 20, (v) => PHONE_RE.test(v), "Contact phone must be 7 to 20 digits"));
  add("address", optionalText(body, "address", 300, null, "Address can be up to 300 characters"));
  add("logoUrl", optionalText(body, "logoUrl", 500, (v) => /^https:\/\/\S+$/i.test(v), "Logo must be an https:// image link"));
  return fields;
}

function parseServiceArea(area) {
  const { postalCode, name, city, state } = area ?? {};
  if (typeof postalCode !== "string" || !/^[1-9]\d{5}$/.test(postalCode.trim())) fail(400, "Each PIN code must be a valid 6-digit Indian PIN code");
  for (const [label, value] of [["area name", name], ["city", city], ["state", state]]) {
    if (typeof value !== "string" || !value.trim() || value.trim().length > 100) fail(400, `Each PIN code needs a ${label}`);
  }
  return { postalCode: postalCode.trim(), name: name.trim(), city: city.trim(), state: state.trim() };
}

// ---- Overview -------------------------------------------------------------

export async function getPlatformOverview(req, res, next) {
  try {
    const today = todayUtc();
    const customerWhere = { platformRole: "CUSTOMER", agencyMemberships: { none: {} }, deletedAt: null };
    const openStatuses = ["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER"];
    const [agencies, noCoverage, customers, byStatus, pendingBookings, activeWorkers, overdue, recent, openTickets, platformTickets] = await Promise.all([
      prisma.courierAgency.groupBy({ by: ["isActive"], _count: { _all: true } }),
      prisma.courierAgency.count({ where: { isActive: true, serviceAreas: { none: {} } } }),
      prisma.user.groupBy({ by: ["isActive"], where: customerWhere, _count: { _all: true } }),
      prisma.consignment.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.booking.count({ where: { status: "CONFIRMED", slotDate: { gte: today } } }),
      prisma.agencyUser.count({ where: { role: "DELIVERY_WORKER", isActive: true, agency: { isActive: true }, user: { isActive: true, deletedAt: null } } }),
      prisma.consignment.count({ where: { status: { notIn: TERMINAL }, bookings: { some: { status: "CONFIRMED", slotDate: { lt: today } } } } }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: { select: { name: true, email: true } } } }),
      prisma.supportTicket.count({ where: { status: { in: openStatuses } } }),
      prisma.supportTicket.count({ where: { status: { in: openStatuses }, agencyId: null } }),
    ]);
    const by = (rows, key) => rows.find((r) => r.isActive === key)?._count._all ?? 0;
    const status = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
    const sum = (...keys) => keys.reduce((n, k) => n + (status[k] ?? 0), 0);

    return res.json({
      success: true,
      data: {
        agencies: { total: by(agencies, true) + by(agencies, false), active: by(agencies, true), inactive: by(agencies, false), withoutCoverage: noCoverage },
        customers: { total: by(customers, true) + by(customers, false), active: by(customers, true), inactive: by(customers, false) },
        consignments: {
          total: sum(...CONSIGNMENT_STATUSES),
          inProgress: sum("CREATED", "CONFIRMED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "FAILED_DELIVERY"),
          delivered: sum("DELIVERED"),
          cancelled: sum("CANCELLED"),
          failed: sum("FAILED_DELIVERY"),
          overdue,
        },
        bookings: { pending: pendingBookings },
        workers: { active: activeWorkers },
        support: { open: openTickets, platformOpen: platformTickets },
        recentActivity: recent,
      },
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// ---- Agencies -------------------------------------------------------------

export async function listAgencies(req, res, next) {
  try {
    const q = searchText(req.query.q);
    const { status } = req.query;
    if (status !== undefined && !["active", "inactive"].includes(status)) fail(400, "status must be active or inactive");
    const agencies = await prisma.courierAgency.findMany({
      where: {
        ...(status ? { isActive: status === "active" } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }, { serviceAreas: { some: { postalCode: { startsWith: q } } } }] } : {}),
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: {
        _count: { select: { serviceAreas: true, consignments: true } },
        userMemberships: { where: { role: "AGENCY_ADMIN" }, select: { isActive: true, user: { select: { name: true, email: true } } } },
      },
    });
    const open = await prisma.consignment.groupBy({ by: ["agencyId"], where: { status: { notIn: TERMINAL } }, _count: { _all: true } });
    const openBy = new Map(open.map((r) => [r.agencyId, r._count._all]));
    return res.json({
      success: true,
      data: agencies.map(({ userMemberships, _count, ...a }) => ({
        ...a,
        admins: userMemberships.map((m) => ({ ...m.user, isActive: m.isActive })),
        pinCodes: _count.serviceAreas,
        consignments: _count.consignments,
        openConsignments: openBy.get(a.id) ?? 0,
      })),
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// POST /api/admin/agencies  { name, slug, description?, contactEmail?, contactPhone?, address?, logoUrl?,
//   isActive?, admin: { name, email, password }, serviceAreas?: [{ postalCode, name, city, state }] }
export async function createAgency(req, res, next) {
  try {
    const body = req.body ?? {};
    const profile = parseAgencyProfile(body, { requireName: true });
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60) fail(400, "Slug must use lowercase letters, numbers and single dashes");
    const admin = body.admin ?? {};
    if (typeof admin.name !== "string" || !admin.name.trim()) fail(400, "Administrator name is required");
    if (typeof admin.email !== "string" || !EMAIL_RE.test(admin.email.trim())) fail(400, "Administrator email must be valid");
    if (typeof admin.password !== "string" || admin.password.length < 8) fail(400, "Administrator password must be at least 8 characters");
    const areas = Array.isArray(body.serviceAreas) ? body.serviceAreas.map(parseServiceArea) : [];
    if (new Set(areas.map((a) => a.postalCode)).size !== areas.length) fail(400, "A PIN code is listed twice");
    if (areas.length > 200) fail(400, "Add at most 200 PIN codes at once");
    const isActive = body.isActive === undefined ? true : body.isActive;
    if (typeof isActive !== "boolean") fail(400, "isActive must be true or false");

    const email = admin.email.trim().toLowerCase();
    if (await prisma.courierAgency.findUnique({ where: { slug } })) fail(409, "That slug is already used by another agency");
    if (await prisma.user.findUnique({ where: { email } })) fail(409, "An account with the administrator email already exists");
    const passwordHash = await bcrypt.hash(admin.password, 12);

    const agency = await prisma.$transaction(async (tx) => {
      const created = await tx.courierAgency.create({ data: { ...profile, slug, isActive, deactivatedAt: isActive ? null : new Date() } });
      const user = await tx.user.create({ data: { name: admin.name.trim(), email, passwordHash } });
      await tx.agencyUser.create({ data: { userId: user.id, agencyId: created.id, role: "AGENCY_ADMIN" } });
      if (areas.length) await tx.serviceArea.createMany({ data: areas.map((a) => ({ ...a, agencyId: created.id })) });
      await recordAudit(req, {
        action: "AGENCY_CREATED", entityType: "Agency", entityId: created.id,
        summary: `Created agency “${created.name}” with administrator ${email}${areas.length ? ` and ${areas.length} PIN codes` : ""}`,
        metadata: { slug, isActive, pinCodes: areas.map((a) => a.postalCode) },
      }, tx);
      return created;
    });
    return res.status(201).json({ success: true, data: agency });
  } catch (error) {
    if (error?.code === "P2002") return res.status(409).json({ success: false, message: "Slug, administrator email or PIN code already exists" });
    return sendControllerError(res, next, error);
  }
}

export async function getAgency(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Agency not found");
    const id = req.params.id;
    const today = todayUtc();
    const agency = await prisma.courierAgency.findUnique({
      where: { id },
      include: {
        serviceAreas: { orderBy: { postalCode: "asc" }, select: { id: true, postalCode: true, name: true, city: true, state: true } },
        userMemberships: {
          orderBy: [{ role: "asc" }, { createdAt: "asc" }],
          select: { id: true, role: true, isActive: true, createdAt: true, user: { select: { id: true, name: true, email: true, isActive: true } } },
        },
      },
    });
    if (!agency) fail(404, "Agency not found");

    const [byStatus, bookingsByStatus, attempts, upcomingSlots, upcomingBooked, ticketCount] = await Promise.all([
      prisma.consignment.groupBy({ by: ["status"], where: { agencyId: id }, _count: { _all: true } }),
      prisma.booking.groupBy({ by: ["status"], where: { agencyId: id }, _count: { _all: true } }),
      prisma.deliveryAttempt.groupBy({ by: ["status"], where: { consignment: { agencyId: id } }, _count: { _all: true } }),
      prisma.deliverySlot.findMany({ where: { agencyId: id, date: { gte: today } }, select: { capacity: true, isActive: true } }),
      prisma.booking.count({ where: { agencyId: id, status: "CONFIRMED", slotDate: { gte: today } } }),
      prisma.supportTicket.count({ where: { agencyId: id } }),
    ]);
    const status = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
    const bookingStatus = Object.fromEntries(bookingsByStatus.map((r) => [r.status, r._count._all]));
    const attemptCount = (s) => attempts.find((a) => a.status === s)?._count._all ?? 0;
    const successful = attemptCount("SUCCESSFUL");
    const failedAttempts = attemptCount("FAILED");
    const totalConsignments = Object.values(status).reduce((a, b) => a + b, 0);
    const totalBookings = Object.values(bookingStatus).reduce((a, b) => a + b, 0);
    const openSlots = upcomingSlots.filter((s) => s.isActive);

    const { userMemberships, ...profile } = agency;
    return res.json({
      success: true,
      data: {
        ...profile,
        staff: userMemberships,
        performance: {
          consignmentsByStatus: status,
          totalConsignments,
          openConsignments: totalConsignments - (status.DELIVERED ?? 0) - (status.CANCELLED ?? 0),
          bookingsByStatus: bookingStatus,
          totalBookings,
          attempts: { successful, failed: failedAttempts, successRate: successful + failedAttempts ? successful / (successful + failedAttempts) : null },
        },
        slots: { upcoming: upcomingSlots.length, open: openSlots.length, capacity: openSlots.reduce((n, s) => n + s.capacity, 0), booked: upcomingBooked },
        // Hard deletion is only possible for an agency that never handled a parcel.
        supportTickets: ticketCount,
        canDelete: totalConsignments === 0 && totalBookings === 0 && ticketCount === 0,
      },
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function updateAgency(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Agency not found");
    if (req.body && Object.prototype.hasOwnProperty.call(req.body, "slug")) fail(400, "The slug can't be changed after creation");
    const fields = parseAgencyProfile(req.body ?? {});
    if (!Object.keys(fields).length) fail(400, "Nothing to update");
    const agency = await prisma.$transaction(async (tx) => {
      const before = await tx.courierAgency.findUnique({ where: { id: req.params.id } });
      if (!before) fail(404, "Agency not found");
      const updated = await tx.courierAgency.update({ where: { id: before.id }, data: fields });
      const changed = Object.keys(fields).filter((k) => (before[k] ?? null) !== (updated[k] ?? null));
      if (changed.length) {
        await recordAudit(req, {
          action: "AGENCY_UPDATED", entityType: "Agency", entityId: before.id,
          summary: `Updated ${changed.join(", ")} for “${updated.name}”`,
          metadata: { changed, before: Object.fromEntries(changed.map((k) => [k, before[k]])) },
        }, tx);
      }
      return updated;
    });
    return res.json({ success: true, data: agency });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function setAgencyStatus(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Agency not found");
    const { isActive } = req.body ?? {};
    if (typeof isActive !== "boolean") fail(400, "isActive must be true or false");
    const result = await prisma.$transaction(async (tx) => {
      const agency = await tx.courierAgency.findUnique({ where: { id: req.params.id } });
      if (!agency) fail(404, "Agency not found");
      if (agency.isActive === isActive) return { agency, openConsignments: null };
      const openConsignments = await tx.consignment.count({ where: { agencyId: agency.id, status: { notIn: TERMINAL } } });
      const updated = await tx.courierAgency.update({ where: { id: agency.id }, data: { isActive, deactivatedAt: isActive ? null : new Date() } });
      await recordAudit(req, {
        action: isActive ? "AGENCY_ACTIVATED" : "AGENCY_DEACTIVATED", entityType: "Agency", entityId: agency.id,
        summary: isActive ? `Reactivated “${agency.name}”` : `Deactivated “${agency.name}” (${openConsignments} open parcels at the time)`,
        metadata: { openConsignments },
      }, tx);
      return { agency: updated, openConsignments };
    });
    return res.json({ success: true, data: result.agency, openConsignments: result.openConsignments });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// Permanent deletion, allowed only when the agency never handled a parcel or
// booking. Its staff accounts are deactivated (not deleted) so they cannot
// fall back to signing in as customers.
export async function deleteAgency(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Agency not found");
    const result = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw`SELECT "id" FROM "CourierAgency" WHERE "id" = ${req.params.id}::uuid FOR UPDATE`;
      if (!rows.length) fail(404, "Agency not found");
      const agency = await tx.courierAgency.findUnique({ where: { id: req.params.id }, include: { userMemberships: { select: { userId: true } } } });
      const [consignments, bookings, tickets] = await Promise.all([
        tx.consignment.count({ where: { agencyId: agency.id } }),
        tx.booking.count({ where: { agencyId: agency.id } }),
        tx.supportTicket.count({ where: { agencyId: agency.id } }),
      ]);
      if (consignments || bookings || tickets) {
        fail(409, `“${agency.name}” has ${consignments} parcels, ${bookings} bookings and ${tickets} support requests on record, so it can't be deleted. Deactivate it instead to keep that history.`);
      }
      const staffIds = agency.userMemberships.map((m) => m.userId);
      await tx.courierAgency.delete({ where: { id: agency.id } }); // cascades memberships, PIN codes and empty slots
      const orphaned = await tx.user.findMany({ where: { id: { in: staffIds }, agencyMemberships: { none: {} }, platformRole: "CUSTOMER" }, select: { id: true } });
      if (orphaned.length) {
        await tx.user.updateMany({ where: { id: { in: orphaned.map((u) => u.id) } }, data: { isActive: false, deactivatedAt: new Date() } });
      }
      await recordAudit(req, {
        action: "AGENCY_DELETED", entityType: "Agency", entityId: agency.id,
        summary: `Deleted agency “${agency.name}” (${agency.slug}); ${orphaned.length} staff accounts deactivated`,
        metadata: { slug: agency.slug, staffDeactivated: orphaned.length },
      }, tx);
      return { name: agency.name, staffDeactivated: orphaned.length };
    });
    return res.json({ success: true, data: result });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function addAgencyServiceAreas(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Agency not found");
    const list = Array.isArray(req.body?.serviceAreas) ? req.body.serviceAreas : [req.body];
    const areas = list.map(parseServiceArea);
    if (!areas.length || areas.length > 200) fail(400, "Add between 1 and 200 PIN codes");
    if (new Set(areas.map((a) => a.postalCode)).size !== areas.length) fail(400, "A PIN code is listed twice");
    const result = await prisma.$transaction(async (tx) => {
      const agency = await tx.courierAgency.findUnique({ where: { id: req.params.id }, select: { id: true, name: true } });
      if (!agency) fail(404, "Agency not found");
      const existing = await tx.serviceArea.findMany({ where: { agencyId: agency.id, postalCode: { in: areas.map((a) => a.postalCode) } }, select: { postalCode: true } });
      if (existing.length) fail(409, `Already listed for this agency: ${existing.map((e) => e.postalCode).join(", ")}`);
      await tx.serviceArea.createMany({ data: areas.map((a) => ({ ...a, agencyId: agency.id })) });
      await recordAudit(req, {
        action: "SERVICE_AREA_ADDED", entityType: "Agency", entityId: agency.id,
        summary: `Added PIN ${areas.map((a) => a.postalCode).join(", ")} to “${agency.name}”`,
      }, tx);
      return areas.length;
    });
    return res.status(201).json({ success: true, data: { added: result } });
  } catch (error) {
    if (error?.code === "P2002") return res.status(409).json({ success: false, message: "That PIN code is already listed for this agency" });
    return sendControllerError(res, next, error);
  }
}

// ---- Customers ------------------------------------------------------------
// Customers are CUSTOMER-role users with no agency membership (staff accounts
// are managed by their agency).

const customerBase = { platformRole: "CUSTOMER", agencyMemberships: { none: {} } };
const customerSelect = {
  id: true, name: true, email: true, phone: true, isActive: true, deactivatedAt: true, deletedAt: true, createdAt: true, googleId: true,
  _count: { select: { consignments: true, bookings: true } },
};
const customerView = ({ googleId, _count, ...c }) => ({ ...c, signInMethod: googleId ? "Google" : "Password", consignments: _count.consignments, bookings: _count.bookings });

export async function listCustomers(req, res, next) {
  try {
    const p = paging(req.query);
    const q = searchText(req.query.q);
    const { status = "current" } = req.query;
    const statusWhere = {
      current: { deletedAt: null },
      active: { deletedAt: null, isActive: true },
      inactive: { deletedAt: null, isActive: false },
      deleted: { deletedAt: { not: null } },
    }[status];
    if (!statusWhere) fail(400, "status must be current, active, inactive or deleted");
    const where = {
      ...customerBase, ...statusWhere,
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit, select: customerSelect }),
      prisma.user.count({ where }),
    ]);
    return res.json({ success: true, data: rows.map(customerView), pagination: pagination(p, total) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function getCustomer(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Customer not found");
    const customer = await prisma.user.findFirst({ where: { id: req.params.id, ...customerBase }, select: customerSelect });
    if (!customer) fail(404, "Customer not found");
    const [consignments, bookings, history, tickets] = await Promise.all([
      prisma.consignment.findMany({
        where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 50,
        select: { id: true, trackingNumber: true, status: true, receiverName: true, receiverPostalCode: true, createdAt: true, agency: { select: { id: true, name: true } }, bookings: activeBooking },
      }),
      prisma.booking.findMany({
        where: { customerId: customer.id }, orderBy: { bookedAt: "desc" }, take: 50,
        include: { consignment: { select: { trackingNumber: true, status: true } }, agency: { select: { name: true } } },
      }),
      prisma.auditLog.findMany({ where: { entityType: "Customer", entityId: customer.id }, orderBy: { createdAt: "desc" }, take: 20, include: { actor: { select: { name: true, email: true } } } }),
      prisma.supportTicket.findMany({
        where: { customerId: customer.id }, orderBy: { lastMessageAt: "desc" }, take: 50,
        select: { id: true, number: true, subject: true, category: true, status: true, lastMessageAt: true, agency: { select: { id: true, name: true } }, consignment: { select: { trackingNumber: true } } },
      }),
    ]);
    return res.json({
      success: true,
      data: {
        ...customerView(customer),
        openConsignments: consignments.filter((c) => !TERMINAL.includes(c.status)).length,
        consignmentList: consignments.map(withActiveBooking),
        bookingList: bookings.map(bookingView),
        history,
        tickets,
      },
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function setCustomerStatus(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Customer not found");
    const { isActive } = req.body ?? {};
    if (typeof isActive !== "boolean") fail(400, "isActive must be true or false");
    const customer = await prisma.$transaction(async (tx) => {
      const c = await tx.user.findFirst({ where: { id: req.params.id, ...customerBase } });
      if (!c) fail(404, "Customer not found");
      if (c.deletedAt) fail(409, "This account was deleted and can't be reactivated");
      if (c.isActive === isActive) return c;
      const updated = await tx.user.update({ where: { id: c.id }, data: { isActive, deactivatedAt: isActive ? null : new Date() } });
      await recordAudit(req, {
        action: isActive ? "CUSTOMER_REACTIVATED" : "CUSTOMER_DEACTIVATED", entityType: "Customer", entityId: c.id,
        summary: `${isActive ? "Reactivated" : "Deactivated"} customer ${c.email}`,
      }, tx);
      return updated;
    });
    return res.json({ success: true, data: { id: customer.id, isActive: customer.isActive } });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// Soft delete: the account can no longer sign in and its name, email, phone and
// sign-in details are wiped. Parcels, bookings and delivery records are kept
// (they hold the sender/receiver details needed for the delivery history).
export async function deleteCustomer(req, res, next) {
  try {
    if (!isUuid(req.params.id)) fail(404, "Customer not found");
    const result = await prisma.$transaction(async (tx) => {
      const c = await tx.user.findFirst({ where: { id: req.params.id, ...customerBase } });
      if (!c) fail(404, "Customer not found");
      if (c.deletedAt) fail(409, "This account is already deleted");
      const open = await tx.consignment.count({ where: { customerId: c.id, status: { notIn: TERMINAL } } });
      if (open) fail(409, `This customer has ${open} parcel${open === 1 ? "" : "s"} still in progress. Wait until ${open === 1 ? "it is" : "they are"} delivered or cancelled, or deactivate the account instead.`);
      const kept = await tx.consignment.count({ where: { customerId: c.id } });
      const openTickets = await tx.supportTicket.findMany({ where: { customerId: c.id, status: { in: ["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER"] } }, select: { id: true } });
      if (openTickets.length) {
        await tx.supportTicket.updateMany({ where: { id: { in: openTickets.map((t) => t.id) } }, data: { status: "CLOSED", closedAt: new Date() } });
        await tx.supportMessage.createMany({ data: openTickets.map((t) => ({ ticketId: t.id, authorSide: "SYSTEM", body: "Closed because the customer's account was deleted." })) });
      }
      const now = new Date();
      await tx.user.update({
        where: { id: c.id },
        data: { email: `deleted-${c.id}@deleted.ontime.invalid`, name: null, phone: null, passwordHash: null, googleId: null, isActive: false, deactivatedAt: c.deactivatedAt ?? now, deletedAt: now },
      });
      await recordAudit(req, {
        action: "CUSTOMER_DELETED", entityType: "Customer", entityId: c.id,
        summary: `Deleted customer account (was ${c.email}); ${kept} parcel records kept`,
        metadata: { parcelsKept: kept },
      }, tx);
      return { parcelsKept: kept };
    });
    return res.json({ success: true, data: result });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// ---- Operations -----------------------------------------------------------

export async function listAllConsignments(req, res, next) {
  try {
    const p = paging(req.query);
    const { agencyId, status, flag } = req.query;
    const q = searchText(req.query.q);
    if (agencyId !== undefined && !isUuid(agencyId)) fail(400, "agencyId must be a valid id");
    if (status !== undefined && !CONSIGNMENT_STATUSES.includes(status)) fail(400, "Invalid status");
    if (flag !== undefined && !["overdue", "failed", "unassigned"].includes(flag)) fail(400, "flag must be overdue, failed or unassigned");
    const today = todayUtc();
    const where = {
      ...(agencyId ? { agencyId } : {}),
      ...(status ? { status } : {}),
      ...(flag === "failed" ? { status: "FAILED_DELIVERY" } : {}),
      ...(flag === "overdue" ? { status: { notIn: TERMINAL }, bookings: { some: { status: "CONFIRMED", slotDate: { lt: today } } } } : {}),
      ...(flag === "unassigned" ? { status: { notIn: TERMINAL }, assignments: { none: { isActive: true } } } : {}),
      ...(q ? { OR: [
        { trackingNumber: { contains: q, mode: "insensitive" } },
        { receiverName: { contains: q, mode: "insensitive" } },
        { customer: { email: { contains: q, mode: "insensitive" } } },
        { customer: { name: { contains: q, mode: "insensitive" } } },
      ] } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.consignment.findMany({
        where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit,
        select: {
          id: true, trackingNumber: true, status: true, receiverName: true, receiverPostalCode: true, senderPostalCode: true, createdAt: true,
          agency: { select: { id: true, name: true, isActive: true } },
          customer: { select: { id: true, name: true, email: true } },
          bookings: activeBooking,
          assignments: { where: { isActive: true }, take: 1, select: { employee: { select: { name: true } } } },
        },
      }),
      prisma.consignment.count({ where }),
    ]);
    return res.json({
      success: true,
      data: rows.map(({ assignments, ...c }) => ({ ...withActiveBooking(c), worker: assignments[0]?.employee ?? null })),
      pagination: pagination(p, total),
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function listAllBookings(req, res, next) {
  try {
    const p = paging(req.query);
    const { agencyId, status, date } = req.query;
    if (agencyId !== undefined && !isUuid(agencyId)) fail(400, "agencyId must be a valid id");
    if (status !== undefined && !["CONFIRMED", "CANCELLED", "COMPLETED"].includes(status)) fail(400, "Invalid booking status");
    let slotDate;
    if (date !== undefined) {
      const parsed = dateOnly(date, { allowPast: true });
      if (!parsed) fail(400, "date must use YYYY-MM-DD format");
      slotDate = dayBounds(parsed);
    }
    const where = { ...(agencyId ? { agencyId } : {}), ...(status ? { status } : {}), ...(slotDate ? { slotDate } : {}) };
    const [rows, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where, orderBy: [{ slotDate: "desc" }, { slotStartTime: "asc" }], skip: p.skip, take: p.limit,
        include: { consignment: { select: { trackingNumber: true, status: true } }, agency: { select: { name: true } }, customer: { select: { name: true, email: true } } },
      }),
      prisma.booking.count({ where }),
    ]);
    return res.json({ success: true, data: rows.map((b) => ({ ...bookingView(b), customer: b.customer })), pagination: pagination(p, total) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// Which PIN codes are served, and by which agencies.
export async function getCoverage(req, res, next) {
  try {
    const q = searchText(req.query.q);
    const areas = await prisma.serviceArea.findMany({
      where: q ? { OR: [{ postalCode: { startsWith: q } }, { city: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {},
      orderBy: [{ postalCode: "asc" }],
      select: { postalCode: true, name: true, city: true, state: true, agency: { select: { id: true, name: true, isActive: true } } },
    });
    const byPin = new Map();
    for (const a of areas) {
      if (!byPin.has(a.postalCode)) byPin.set(a.postalCode, { postalCode: a.postalCode, name: a.name, city: a.city, state: a.state, agencies: [] });
      byPin.get(a.postalCode).agencies.push(a.agency);
    }
    const pins = [...byPin.values()].map((pin) => ({ ...pin, activeAgencies: pin.agencies.filter((a) => a.isActive).length }));
    return res.json({ success: true, data: pins, summary: { pinCodes: pins.length, servedByActive: pins.filter((x) => x.activeAgencies > 0).length } });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const p = paging(req.query, 30);
    const { entityType, action, entityId } = req.query;
    const where = {
      ...(typeof entityType === "string" && entityType ? { entityType } : {}),
      ...(typeof action === "string" && action ? { action } : {}),
      ...(typeof entityId === "string" && entityId ? { entityId } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit, include: { actor: { select: { name: true, email: true } } } }),
      prisma.auditLog.count({ where }),
    ]);
    return res.json({ success: true, data: rows, pagination: pagination(p, total) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

