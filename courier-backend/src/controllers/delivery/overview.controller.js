import prisma from "../../config/database.js";
import {
  CONSIGNMENT_TERMINAL_STATUSES, dateLabel, dateOnly, dayBounds, fail, sendControllerError, slotView, timeLabel,
} from "./shared.js";

// The agency's "today" comes from the client (its local calendar date) so the
// schedule matches what the dispatcher sees on the wall clock; it defaults to
// the server's UTC date.
function requestedDay(query) {
  if (query.date === undefined) return dateOnly(new Date().toISOString().slice(0, 10), { allowPast: true });
  const date = dateOnly(query.date, { allowPast: true });
  if (!date) fail(400, "date must use YYYY-MM-DD format");
  return date;
}

const activeBookingStatuses = ["CONFIRMED", "COMPLETED"];

// GET /api/delivery/agency/overview?date=YYYY-MM-DD
// Every number is counted from this agency's own rows.
export async function getAgencyOverview(req, res, next) {
  try {
    const agencyId = req.agency.id;
    const day = requestedDay(req.query);
    const open = { agencyId, status: { notIn: CONSIGNMENT_TERMINAL_STATUSES } };

    const [agency, byStatus, needSlot, unassigned, upcomingBookings, cancelledBookings, workers, slots, todaysBookings, openTickets] = await Promise.all([
      prisma.courierAgency.findUnique({ where: { id: agencyId }, select: { id: true, name: true, slug: true } }),
      prisma.consignment.groupBy({ by: ["status"], where: { agencyId }, _count: { _all: true } }),
      prisma.consignment.count({ where: { ...open, bookings: { none: { status: { in: activeBookingStatuses } } } } }),
      prisma.consignment.count({ where: { ...open, assignments: { none: { isActive: true } } } }),
      prisma.booking.count({ where: { agencyId, status: "CONFIRMED", slotDate: { gte: day } } }),
      prisma.booking.count({ where: { agencyId, status: "CANCELLED" } }),
      prisma.agencyUser.groupBy({ by: ["isActive"], where: { agencyId, role: "DELIVERY_WORKER" }, _count: { _all: true } }),
      prisma.deliverySlot.findMany({
        where: { agencyId, date: day },
        orderBy: { startTime: "asc" },
        select: { id: true, agencyId: true, date: true, startTime: true, endTime: true, capacity: true, isActive: true },
      }),
      prisma.booking.findMany({
        where: { agencyId, slotDate: dayBounds(day), status: { in: activeBookingStatuses } },
        orderBy: [{ slotStartTime: "asc" }, { bookedAt: "asc" }],
        select: {
          id: true, slotId: true, status: true, slotStartTime: true, slotEndTime: true,
          consignment: {
            select: {
              id: true, trackingNumber: true, status: true, receiverName: true, receiverPostalCode: true,
              assignments: { where: { isActive: true }, take: 1, select: { employee: { select: { id: true, name: true } } } },
            },
          },
        },
      }),
      prisma.supportTicket.count({ where: { agencyId, status: { in: ["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER"] } } }),
    ]);

    const statusCounts = Object.fromEntries(byStatus.map((row) => [row.status, row._count._all]));
    const count = (...statuses) => statuses.reduce((sum, status) => sum + (statusCounts[status] ?? 0), 0);
    const bookedPerSlot = todaysBookings.reduce((map, b) => (b.status === "CONFIRMED" ? map.set(b.slotId, (map.get(b.slotId) ?? 0) + 1) : map), new Map());
    const workerCount = (active) => workers.find((row) => row.isActive === active)?._count._all ?? 0;

    return res.status(200).json({
      success: true,
      data: {
        agency,
        role: req.agency.role,
        date: dateLabel(day),
        consignments: {
          total: count(...Object.keys(statusCounts)),
          byStatus: statusCounts,
          pending: count("CREATED", "CONFIRMED"),
          inProgress: count("PICKED_UP", "IN_TRANSIT"),
          outForDelivery: count("OUT_FOR_DELIVERY"),
          delivered: count("DELIVERED"),
          failed: count("FAILED_DELIVERY"),
          cancelled: count("CANCELLED"),
          needSlot,
          unassigned,
        },
        bookings: { upcoming: upcomingBookings, cancelled: cancelledBookings },
        workers: { active: workerCount(true), inactive: workerCount(false) },
        support: { open: openTickets },
        today: {
          slots: slots.map((slot) => slotView(slot, bookedPerSlot.get(slot.id) ?? 0)),
          deliveries: todaysBookings.map((b) => ({
            bookingId: b.id,
            slotId: b.slotId,
            bookingStatus: b.status,
            startTime: timeLabel(b.slotStartTime),
            endTime: timeLabel(b.slotEndTime),
            consignment: {
              id: b.consignment.id,
              trackingNumber: b.consignment.trackingNumber,
              status: b.consignment.status,
              receiverName: b.consignment.receiverName,
              receiverPostalCode: b.consignment.receiverPostalCode,
            },
            worker: b.consignment.assignments[0]?.employee ?? null,
          })),
        },
      },
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}

// GET /api/delivery/agency/reports?days=7..90&date=YYYY-MM-DD
// Daily series end on `date` (the client's today). Nothing is estimated: rates
// are null when there is nothing to divide by.
export async function getAgencyReports(req, res, next) {
  try {
    const agencyId = req.agency.id;
    const end = requestedDay(req.query);
    const daysValue = req.query.days ?? "14";
    if (!/^\d+$/.test(String(daysValue)) || Number(daysValue) < 7 || Number(daysValue) > 90) fail(400, "days must be a whole number from 7 to 90");
    const days = Number(daysValue);
    const start = new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
    const range = { gte: start, lt: new Date(end.getTime() + 24 * 60 * 60 * 1000) };

    const [deliveredEvents, bookingsMade, attempts, slots, slotBookings, workers, activeAssignments] = await Promise.all([
      prisma.consignmentStatusHistory.findMany({
        where: { toStatus: "DELIVERED", createdAt: range, consignment: { agencyId } },
        select: { createdAt: true },
      }),
      prisma.booking.findMany({ where: { agencyId, bookedAt: range }, select: { bookedAt: true } }),
      prisma.deliveryAttempt.groupBy({
        by: ["workerId", "status"], where: { attemptedAt: range, consignment: { agencyId } }, _count: { _all: true },
      }),
      prisma.deliverySlot.findMany({ where: { agencyId, date: range, isActive: true }, select: { id: true, capacity: true } }),
      prisma.booking.count({ where: { agencyId, slotDate: range, status: { in: activeBookingStatuses } } }),
      prisma.agencyUser.findMany({
        where: { agencyId, role: "DELIVERY_WORKER" },
        orderBy: { createdAt: "asc" },
        select: { isActive: true, user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.deliveryAssignment.groupBy({ by: ["employeeId"], where: { agencyId, isActive: true }, _count: { _all: true } }),
    ]);

    // UTC calendar days, matching how slot dates are stored.
    const series = [];
    for (let i = 0; i < days; i += 1) series.push(dateLabel(new Date(start.getTime() + i * 24 * 60 * 60 * 1000)));
    const perDay = (rows, field) => {
      const counts = new Map(series.map((d) => [d, 0]));
      rows.forEach((row) => { const d = dateLabel(row[field]); if (counts.has(d)) counts.set(d, counts.get(d) + 1); });
      return series.map((date) => ({ date, count: counts.get(date) }));
    };

    const attemptCount = (status, workerId) => attempts
      .filter((a) => a.status === status && (workerId === undefined || a.workerId === workerId))
      .reduce((sum, a) => sum + a._count._all, 0);
    const successful = attemptCount("SUCCESSFUL");
    const failed = attemptCount("FAILED");
    const capacity = slots.reduce((sum, slot) => sum + slot.capacity, 0);
    const assigned = new Map(activeAssignments.map((row) => [row.employeeId, row._count._all]));

    return res.status(200).json({
      success: true,
      data: {
        from: series[0],
        to: series[series.length - 1],
        days,
        deliveredPerDay: perDay(deliveredEvents, "createdAt"),
        bookingsPerDay: perDay(bookingsMade, "bookedAt"),
        attempts: { successful, failed, successRate: successful + failed ? successful / (successful + failed) : null },
        slotUtilisation: { slots: slots.length, capacity, booked: slotBookings, rate: capacity ? slotBookings / capacity : null },
        workers: workers.map(({ isActive, user }) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          isActive,
          activeAssignments: assigned.get(user.id) ?? 0,
          successful: attemptCount("SUCCESSFUL", user.id),
          failed: attemptCount("FAILED", user.id),
        })),
      },
    });
  } catch (error) {
    return sendControllerError(res, next, error);
  }
}
