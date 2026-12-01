import { randomBytes } from "node:crypto";
import prisma from "../config/database.js";
import { recordAudit } from "../services/audit.js";
import { fail, isUuid, sendControllerError } from "./delivery/shared.js";

// Customer care. Routing rule: a ticket about a parcel always goes to the
// agency that owns that parcel (read from the database, never from the client).
// A general ticket goes to an active agency the customer picks, or to OnTime
// platform support when no agency is chosen.

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED", "CLOSED"];
export const TICKET_CATEGORIES = ["DELIVERY_DELAY", "FAILED_DELIVERY", "RESCHEDULING", "BOOKING_PROBLEM", "TRACKING_ISSUE", "INCORRECT_INFORMATION", "OTHER"];
const PRIORITIES = ["NORMAL", "HIGH", "URGENT"];
const OPEN_STATUSES = ["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER"];
const STATUS_WORDS = { OPEN: "Open", IN_PROGRESS: "In progress", AWAITING_CUSTOMER: "Awaiting customer", RESOLVED: "Resolved", CLOSED: "Closed" };
const MAX_NEW_TICKETS_PER_DAY = 10;

const firstName = (name) => (name || "").trim().split(/\s+/)[0] || null;

function parseBody(value, { field = "Message", max = 4000 } = {}) {
  if (typeof value !== "string" || !value.trim()) fail(400, `${field} is required`);
  if (value.trim().length > max) fail(400, `${field} can be up to ${max} characters`);
  return value.trim();
}

function paging(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  if (!Number.isInteger(page) || page < 1) fail(400, "page must be 1 or more");
  return { page, limit: 20, skip: (page - 1) * 20 };
}

// Shared shape. `side` decides how much is shown: customers see staff first
// names only, never internal assignment details.
const ticketInclude = {
  agency: { select: { id: true, name: true } },
  consignment: { select: { id: true, trackingNumber: true, status: true } },
  customer: { select: { id: true, name: true, email: true, deletedAt: true } },
  assignedTo: { select: { id: true, name: true } },
};

function ticketView(t, side) {
  const view = {
    id: t.id, number: t.number, category: t.category, subject: t.subject, status: t.status, priority: t.priority,
    createdAt: t.createdAt, updatedAt: t.updatedAt, lastMessageAt: t.lastMessageAt, resolvedAt: t.resolvedAt, closedAt: t.closedAt,
    agency: t.agency, consignment: t.consignment,
  };
  if (side !== "CUSTOMER") {
    view.customer = t.customer ? { id: t.customer.id, name: t.customer.deletedAt ? "Deleted account" : t.customer.name, email: t.customer.deletedAt ? null : t.customer.email } : null;
    view.assignedTo = t.assignedTo;
  }
  if (t.messages) {
    view.messages = t.messages.map((m) => ({
      id: m.id, authorSide: m.authorSide, body: m.body, createdAt: m.createdAt,
      authorName: m.authorSide === "CUSTOMER" ? (side === "CUSTOMER" ? "You" : m.author?.name || "Customer")
        : m.authorSide === "SYSTEM" ? null
        : side === "CUSTOMER" ? firstName(m.author?.name) : m.author?.name || null,
    }));
  }
  if (t._count) view.messageCount = t._count.messages;
  if (t.lastMessage) view.lastFrom = t.lastMessage[0]?.authorSide ?? null;
  return view;
}

const listInclude = {
  ...ticketInclude,
  _count: { select: { messages: { where: { authorSide: { not: "SYSTEM" } } } } },
  // renamed below: the most recent non-system message, to show who spoke last
  messages: { where: { authorSide: { not: "SYSTEM" } }, orderBy: { createdAt: "desc" }, take: 1, select: { authorSide: true } },
};
const asListRow = (t, side) => ticketView({ ...t, messages: undefined, lastMessage: t.messages }, side);

const detailInclude = {
  ...ticketInclude,
  messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } },
};

async function newTicketNumber(tx) {
  for (let i = 0; i < 5; i += 1) {
    const number = `TKT-${randomBytes(4).toString("hex").toUpperCase()}`;
    if (!await tx.supportTicket.findUnique({ where: { number } })) return number;
  }
  fail(503, "Please try again");
}

// Status side effects shared by every actor.
function statusData(status) {
  return {
    status,
    resolvedAt: status === "RESOLVED" ? new Date() : status === "CLOSED" ? undefined : null,
    closedAt: status === "CLOSED" ? new Date() : null,
  };
}

async function systemNote(tx, ticketId, body) {
  await tx.supportMessage.create({ data: { ticketId, authorSide: "SYSTEM", body } });
}

// ===========================================================================
// Customer
// ===========================================================================

export async function listSupportAgencies(req, res, next) {
  try {
    const [agencies, used] = await Promise.all([
      prisma.courierAgency.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.consignment.findMany({ where: { customerId: req.user.userId }, distinct: ["agencyId"], select: { agencyId: true } }),
    ]);
    const mine = new Set(used.map((u) => u.agencyId));
    return res.json({ success: true, data: agencies.map((a) => ({ ...a, usedBefore: mine.has(a.id) })) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function createCustomerTicket(req, res, next) {
  try {
    const { category, consignmentId, agencyId } = req.body ?? {};
    if (!TICKET_CATEGORIES.includes(category)) fail(400, "Choose what the problem is about");
    const subject = parseBody(req.body?.subject, { field: "Subject", max: 120 });
    const message = parseBody(req.body?.message, { field: "Description" });

    const ticket = await prisma.$transaction(async (tx) => {
      const recent = await tx.supportTicket.count({ where: { customerId: req.user.userId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
      if (recent >= MAX_NEW_TICKETS_PER_DAY) fail(429, "You've opened a lot of requests today. Please reply on an existing one or try again tomorrow.");

      let routedAgencyId = null;
      let linkedConsignmentId = null;
      if (consignmentId !== undefined && consignmentId !== null && consignmentId !== "") {
        if (!isUuid(consignmentId)) fail(400, "Choose one of your parcels");
        const parcel = await tx.consignment.findFirst({ where: { id: consignmentId, customerId: req.user.userId }, select: { id: true, agencyId: true, trackingNumber: true } });
        if (!parcel) fail(404, "That parcel isn't on your account");
        routedAgencyId = parcel.agencyId; // the parcel decides the agency
        linkedConsignmentId = parcel.id;
        const duplicate = await tx.supportTicket.findFirst({ where: { consignmentId: parcel.id, customerId: req.user.userId, category, status: { in: OPEN_STATUSES } }, select: { number: true } });
        if (duplicate) fail(409, `You already have an open request about this parcel (${duplicate.number}). Please reply there.`);
      } else if (agencyId !== undefined && agencyId !== null && agencyId !== "") {
        if (!isUuid(agencyId)) fail(400, "Choose a courier agency");
        const agency = await tx.courierAgency.findUnique({ where: { id: agencyId }, select: { id: true, isActive: true } });
        if (!agency || !agency.isActive) fail(422, "That courier agency isn't available. Choose another or contact OnTime support.");
        routedAgencyId = agency.id;
      }

      const created = await tx.supportTicket.create({
        data: {
          number: await newTicketNumber(tx), customerId: req.user.userId, agencyId: routedAgencyId, consignmentId: linkedConsignmentId,
          category, subject, messages: { create: { authorId: req.user.userId, authorSide: "CUSTOMER", body: message } },
        },
        include: detailInclude,
      });
      return created;
    });
    return res.status(201).json({ success: true, data: ticketView(ticket, "CUSTOMER") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function listCustomerTickets(req, res, next) {
  try {
    const { status } = req.query;
    if (status !== undefined && !["open", "closed"].includes(status)) fail(400, "status must be open or closed");
    const tickets = await prisma.supportTicket.findMany({
      where: {
        customerId: req.user.userId,
        ...(status === "open" ? { status: { in: OPEN_STATUSES } } : status === "closed" ? { status: { in: ["RESOLVED", "CLOSED"] } } : {}),
      },
      orderBy: { lastMessageAt: "desc" },
      take: 100,
      include: listInclude,
    });
    return res.json({ success: true, data: tickets.map((t) => asListRow(t, "CUSTOMER")) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

async function findCustomerTicket(client, req) {
  if (!isUuid(req.params.id)) fail(404, "Request not found");
  const ticket = await client.supportTicket.findFirst({ where: { id: req.params.id, customerId: req.user.userId }, include: detailInclude });
  if (!ticket) fail(404, "Request not found");
  return ticket;
}

export async function getCustomerTicket(req, res, next) {
  try {
    return res.json({ success: true, data: ticketView(await findCustomerTicket(prisma, req), "CUSTOMER") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function customerReply(req, res, next) {
  try {
    const body = parseBody(req.body?.body);
    const ticket = await prisma.$transaction(async (tx) => {
      const t = await findCustomerTicket(tx, req);
      if (t.status === "CLOSED") fail(409, "This request is closed. Please open a new one.");
      // A customer reply re-opens a resolved or waiting request.
      const reopen = ["AWAITING_CUSTOMER", "RESOLVED"].includes(t.status);
      await tx.supportMessage.create({ data: { ticketId: t.id, authorId: req.user.userId, authorSide: "CUSTOMER", body } });
      await tx.supportTicket.update({ where: { id: t.id }, data: { lastMessageAt: new Date(), ...(reopen ? statusData("OPEN") : {}) } });
      return findCustomerTicket(tx, req);
    });
    return res.status(201).json({ success: true, data: ticketView(ticket, "CUSTOMER") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

export async function customerCloseTicket(req, res, next) {
  try {
    const ticket = await prisma.$transaction(async (tx) => {
      const t = await findCustomerTicket(tx, req);
      if (t.status === "CLOSED") return t;
      await tx.supportTicket.update({ where: { id: t.id }, data: statusData("CLOSED") });
      await systemNote(tx, t.id, "Closed by the customer.");
      return findCustomerTicket(tx, req);
    });
    return res.json({ success: true, data: ticketView(ticket, "CUSTOMER") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// ===========================================================================
// Staff: agency (AGENCY_ADMIN, DISPATCHER) and platform admin
// ===========================================================================

// Which tickets a staff member may see. Agency staff: their agency only.
// Platform admin: every ticket; may act only on platform-level tickets.
function staffScope(req) {
  return req.agency ? { agencyId: req.agency.id } : {};
}

function staffListWhere(req) {
  const { status, q, assigned, scope, agencyId } = req.query;
  const where = { ...staffScope(req) };
  if (status !== undefined) {
    if (status === "open") where.status = { in: OPEN_STATUSES };
    else if (TICKET_STATUSES.includes(status)) where.status = status;
    else fail(400, "Invalid status filter");
  }
  if (assigned === "me") where.assignedToId = req.user.userId;
  else if (assigned === "none") where.assignedToId = null;
  else if (assigned !== undefined) fail(400, "assigned must be me or none");
  if (!req.agency) {
    if (scope === "platform") where.agencyId = null;
    else if (agencyId !== undefined) {
      if (!isUuid(agencyId)) fail(400, "agencyId must be a valid id");
      where.agencyId = agencyId;
    } else if (scope !== undefined && scope !== "all") fail(400, "scope must be platform or all");
  }
  const text = typeof q === "string" ? q.trim().slice(0, 100) : "";
  if (text) {
    where.OR = [
      { number: { contains: text, mode: "insensitive" } },
      { subject: { contains: text, mode: "insensitive" } },
      { consignment: { trackingNumber: { contains: text, mode: "insensitive" } } },
      { customer: { email: { contains: text, mode: "insensitive" } } },
      { customer: { name: { contains: text, mode: "insensitive" } } },
    ];
  }
  return where;
}

export async function listStaffTickets(req, res, next) {
  try {
    const p = paging(req.query);
    const where = staffListWhere(req);
    const [rows, total, open] = await Promise.all([
      prisma.supportTicket.findMany({ where, orderBy: [{ lastMessageAt: "desc" }], skip: p.skip, take: p.limit, include: listInclude }),
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.count({ where: { ...staffScope(req), status: { in: OPEN_STATUSES } } }),
    ]);
    const side = req.agency ? "AGENCY" : "PLATFORM";
    return res.json({
      success: true,
      data: rows.map((t) => asListRow(t, side)),
      pagination: { page: p.page, limit: p.limit, total, totalPages: Math.max(1, Math.ceil(total / p.limit)) },
      openCount: open,
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

async function findStaffTicket(client, req) {
  if (!isUuid(req.params.id)) fail(404, "Ticket not found");
  const ticket = await client.supportTicket.findFirst({ where: { id: req.params.id, ...staffScope(req) }, include: detailInclude });
  if (!ticket) fail(404, "Ticket not found");
  return ticket;
}

// Platform admins read every ticket but only answer OnTime-level ones; an
// agency's tickets are that agency's to answer.
function assertCanAct(req, ticket) {
  if (!req.agency && ticket.agencyId) fail(403, `This request belongs to ${ticket.agency?.name || "an agency"}. Only that agency can reply.`);
}

export async function getStaffTicket(req, res, next) {
  try {
    const ticket = await findStaffTicket(prisma, req);
    return res.json({ success: true, data: { ...ticketView(ticket, req.agency ? "AGENCY" : "PLATFORM"), canReply: !!req.agency || !ticket.agencyId } });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// POST { body, status? }  status after replying: IN_PROGRESS | AWAITING_CUSTOMER (default) | RESOLVED
export async function staffReply(req, res, next) {
  try {
    const body = parseBody(req.body?.body);
    const next_ = req.body?.status ?? "AWAITING_CUSTOMER";
    if (!["IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED"].includes(next_)) fail(400, "After replying, status must be in progress, awaiting customer or resolved");
    const ticket = await prisma.$transaction(async (tx) => {
      const t = await findStaffTicket(tx, req);
      assertCanAct(req, t);
      if (t.status === "CLOSED") fail(409, "This ticket is closed. Re-open it before replying.");
      await tx.supportMessage.create({ data: { ticketId: t.id, authorId: req.user.userId, authorSide: req.agency ? "AGENCY" : "PLATFORM", body } });
      await tx.supportTicket.update({
        where: { id: t.id },
        data: { lastMessageAt: new Date(), ...statusData(next_), ...(t.assignedToId || !req.agency ? {} : { assignedToId: req.user.userId }) },
      });
      return findStaffTicket(tx, req);
    });
    return res.status(201).json({ success: true, data: ticketView(ticket, req.agency ? "AGENCY" : "PLATFORM") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// PATCH { status?, priority?, assignedToId? (agency only, null to unassign) }
export async function updateStaffTicket(req, res, next) {
  try {
    const { status, priority } = req.body ?? {};
    const hasAssignee = Object.prototype.hasOwnProperty.call(req.body ?? {}, "assignedToId");
    if (status !== undefined && !TICKET_STATUSES.includes(status)) fail(400, "Invalid status");
    if (priority !== undefined && !PRIORITIES.includes(priority)) fail(400, "Invalid priority");
    if (hasAssignee && !req.agency) fail(400, "Platform tickets aren't assigned to agency staff");
    if (status === undefined && priority === undefined && !hasAssignee) fail(400, "Nothing to update");

    const ticket = await prisma.$transaction(async (tx) => {
      const t = await findStaffTicket(tx, req);
      assertCanAct(req, t);
      const data = {};
      const notes = [];
      const actor = (await tx.user.findUnique({ where: { id: req.user.userId }, select: { name: true } }))?.name || "Support";
      if (status !== undefined && status !== t.status) {
        Object.assign(data, statusData(status));
        notes.push(`Status changed to ${STATUS_WORDS[status]} by ${firstName(actor) || "support"}.`);
      }
      if (priority !== undefined && priority !== t.priority) data.priority = priority;
      if (hasAssignee) {
        const assignee = req.body.assignedToId;
        if (assignee === null) data.assignedToId = null;
        else {
          if (!isUuid(assignee)) fail(400, "Choose a team member");
          // Only this agency's active admins and dispatchers handle tickets.
          const member = await tx.agencyUser.findFirst({
            where: { userId: assignee, agencyId: req.agency.id, isActive: true, role: { in: ["AGENCY_ADMIN", "DISPATCHER"] }, user: { isActive: true } },
            select: { userId: true },
          });
          if (!member) fail(422, "Tickets can be assigned to your agency's active admins and dispatchers only");
          data.assignedToId = assignee;
        }
      }
      if (Object.keys(data).length) await tx.supportTicket.update({ where: { id: t.id }, data });
      for (const note of notes) await systemNote(tx, t.id, note);
      if (data.status) {
        await recordAudit(req, { action: "TICKET_STATUS_CHANGED", entityType: "SupportTicket", entityId: t.id, summary: `${t.number}: ${STATUS_WORDS[t.status]} → ${STATUS_WORDS[data.status]}` }, tx);
      }
      return findStaffTicket(tx, req);
    });
    return res.json({ success: true, data: ticketView(ticket, req.agency ? "AGENCY" : "PLATFORM") });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// Agency staff who can take tickets.
export async function listSupportAgents(req, res, next) {
  try {
    const members = await prisma.agencyUser.findMany({
      where: { agencyId: req.agency.id, isActive: true, role: { in: ["AGENCY_ADMIN", "DISPATCHER"] }, user: { isActive: true } },
      orderBy: { createdAt: "asc" },
      select: { role: true, user: { select: { id: true, name: true, email: true } } },
    });
    return res.json({ success: true, data: members.map((m) => ({ ...m.user, role: m.role })) });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}
