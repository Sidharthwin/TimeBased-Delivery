
import prisma from "../../config/database.js";

import {
  BOOKING_STATUSES,
  bookingView,
  dateOnly,
  dayBounds,
  isBookableConsignmentStatus,
  isDatabaseConflict,
  isUuid,
  lockBooking,
  lockConsignment,
  lockSlot,
  lockSlots,
  sendControllerError,
} from "./shared.js";

// The courier is already on the way, so the window is fixed.
const OUT_FOR_DELIVERY_MESSAGE = "Your parcel is already out for delivery, so its slot can't be changed or cancelled now. Contact customer care if you need help.";

const bookingInclude = {
  consignment: {
    select: {
      trackingNumber: true,
      status: true,
    },
  },

  agency: {
    select: {
      name: true,
    },
  },
};

async function addHistory(tx, booking, action, actorId, from = null) {
  await tx.bookingHistory.create({
    data: {
      bookingId: booking.id,
      action,
      fromSlotDate: from?.slotDate ?? null,
      fromStartTime: from?.slotStartTime ?? null,
      fromEndTime: from?.slotEndTime ?? null,
      toSlotDate: booking.slotDate ?? null,
      toStartTime: booking.slotStartTime ?? null,
      toEndTime: booking.slotEndTime ?? null,
      changedById: actorId,
    },
  });
}

function validateFilter(query) {
  const where = {};

  if (query.status !== undefined) {
    if (!BOOKING_STATUSES.includes(query.status)) {
      return { error: "Invalid booking status filter" };
    }

    where.status = query.status;
  }

  if (query.date !== undefined) {
    const date = dateOnly(query.date, { allowPast: true });

    if (!date) {
      return { error: "date must use YYYY-MM-DD format" };
    }

    where.slotDate = dayBounds(date);
  }

  return { where };
}


export async function createBooking(req, res, next) {
  try {
    const { slotId, consignmentId } = req.body ?? {};

    if (!isUuid(slotId) || !isUuid(consignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Valid slotId and consignmentId are required",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      if (!await lockConsignment(tx, consignmentId)) {
        return { error: "consignment_not_found" };
      }

      const consignment = await tx.consignment.findFirst({
        where: {
          id: consignmentId,
          customerId: req.user.userId,
        },
        select: {
          id: true,
          agencyId: true,
          customerId: true,
          status: true,
        },
      });

      if (!consignment) {
        return { error: "consignment_not_found" };
      }

      if (!isBookableConsignmentStatus(consignment.status)) {
        return { error: "consignment_not_bookable" };
      }

      if (consignment.status === "OUT_FOR_DELIVERY") {
        return { error: "out_for_delivery" };
      }

      const activeBooking = await tx.booking.findFirst({
        where: {
          consignmentId,
          status: "CONFIRMED",
        },
        select: {
          id: true,
        },
      });

      if (activeBooking) {
        return { error: "already_booked" };
      }

      if (!await lockSlot(tx, slotId)) {
        return { error: "slot_not_found" };
      }

      const slot = await tx.deliverySlot.findUnique({
        where: {
          id: slotId,
        },
        include: { agency: { select: { isActive: true } } },
      });

      if (!slot || slot.agencyId !== consignment.agencyId) {
        return { error: "slot_not_found" };
      }

      // A deactivated agency's slots are closed to new bookings.
      if (!slot.isActive || !slot.agency.isActive) {
        return { error: "slot_inactive" };
      }

      if (slot.date.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10)) {
        return { error: "past_slot" };
      }

      const booked = await tx.booking.count({
        where: {
          slotId,
          status: "CONFIRMED",
        },
      });

      if (booked >= slot.capacity) {
        return { error: "capacity_exhausted" };
      }

      const booking = await tx.booking.create({
        data: {
          consignmentId,
          slotId,
          customerId: req.user.userId,
          agencyId: consignment.agencyId,
          slotDate: slot.date,
          slotStartTime: slot.startTime,
          slotEndTime: slot.endTime,
        },
      });

      await addHistory(tx, booking, "CREATED", req.user.userId);

      return {
        booking: await tx.booking.findUnique({
          where: {
            id: booking.id,
          },
          include: bookingInclude,
        }),
      };
    });

    if (result.error === "consignment_not_found") {
      return res.status(404).json({
        success: false,
        message: "Consignment not found",
      });
    }

    if (result.error === "out_for_delivery") {
      return res.status(409).json({
        success: false,
        message: OUT_FOR_DELIVERY_MESSAGE,
      });
    }

    if (result.error === "consignment_not_bookable") {
      return res.status(422).json({ // Unprocessable Content
        success: false,
        message: "Completed or cancelled consignments cannot be booked",
      });
    }

    if (result.error === "already_booked") {
      return res.status(409).json({
        success: false,
        message: "This consignment already has a confirmed delivery booking",
      });
    }

    if (result.error === "slot_not_found") {
      return res.status(404).json({
        success: false,
        message: "Delivery slot not found for this consignment's agency",
      });
    }

    if (result.error === "slot_inactive") {
      return res.status(422).json({
        success: false,
        message: "This delivery slot is inactive",
      });
    }

    if (result.error === "past_slot") {
      return res.status(422).json({
        success: false,
        message: "Past delivery slots cannot be booked",
      });
    }

    if (result.error === "capacity_exhausted") {
      return res.status(409).json({
        success: false,
        message: "Delivery slot capacity is exhausted",
      });
    }

    return res.status(201).json({
      success: true,
      data: bookingView(result.booking),
    });

  } catch (error) {
    if (isDatabaseConflict(error)) {
      return res.status(409).json({
        success: false,
        message: "Booking conflicts with an existing active booking",
      });
    }

    return sendControllerError(res, next, error);
  }
}


export async function listCustomerBookings(req, res, next) {
  try {
    const filter = validateFilter(req.query);

    if (filter.error) {
      return res.status(400).json({
        success: false,
        message: filter.error,
      });
    }

    const where = {
      customerId: req.user.userId,
      ...filter.where,
    };

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: [
        { slotDate: "asc" },
        { bookedAt: "desc" },
      ],
      include: bookingInclude,
    });

    return res.status(200).json({
      success: true,
      data: bookings.map(bookingView),
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function getCustomerBooking(req, res, next) {
  try {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: req.params.id,
        customerId: req.user.userId,
      },
      include: bookingInclude,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: bookingView(booking),
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function cancelBooking(req, res, next) {
  try {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const initial = await tx.booking.findFirst({
        where: {
          id: req.params.id,
          customerId: req.user.userId,
        },
        select: {
          id: true,
          consignmentId: true,
        },
      });

      if (!initial) {
        return { error: "not_found" };
      }

      if (
        !await lockConsignment(tx, initial.consignmentId) ||
        !await lockBooking(tx, initial.id)
      ) {
        return { error: "not_found" };
      }

      const current = await tx.booking.findFirst({
        where: {
          id: initial.id,
          customerId: req.user.userId,
        },
      });

      if (!current) {
        return { error: "not_found" };
      }

      if (current.status !== "CONFIRMED") {
        return { error: "not_confirmed" };
      }

      const parcel = await tx.consignment.findUnique({
        where: { id: current.consignmentId },
        select: { status: true },
      });
      if (parcel?.status === "OUT_FOR_DELIVERY") {
        return { error: "out_for_delivery" };
      }

      await lockSlots(tx, [current.slotId]);

      const updated = await tx.booking.update({
        where: {
          id: current.id,
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
        },
      });

      await addHistory(tx, updated, "CANCELLED", req.user.userId, current);

      return {
        booking: await tx.booking.findUnique({
          where: {
            id: updated.id,
          },
          include: bookingInclude,
        }),
      };
    });

    if (result.error === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (result.error === "out_for_delivery") {
      return res.status(409).json({
        success: false,
        message: OUT_FOR_DELIVERY_MESSAGE,
      });
    }

    if (result.error === "not_confirmed") {
      return res.status(409).json({
        success: false,
        message: "Only confirmed bookings can be cancelled",
      });
    }

    return res.status(200).json({
      success: true,
      data: bookingView(result.booking),
    });

  } catch (error) {
    if (isDatabaseConflict(error)) {
      return res.status(409).json({
        success: false,
        message: "Booking changed concurrently; reload and try again",
      });
    }

    return sendControllerError(res, next, error);
  }
}


export async function rescheduleBooking(req, res, next) {
  try {
    const { slotId } = req.body ?? {};

    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (!isUuid(slotId)) {
      return res.status(400).json({
        success: false,
        message: "A valid slotId is required",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const initial = await tx.booking.findFirst({
        where: {
          id: req.params.id,
          customerId: req.user.userId,
        },
        select: {
          id: true,
          consignmentId: true,
        },
      });

      if (!initial) {
        return { error: "not_found" };
      }

      if (
        !await lockConsignment(tx, initial.consignmentId) ||
        !await lockBooking(tx, initial.id)
      ) {
        return { error: "not_found" };
      }

      const current = await tx.booking.findFirst({
        where: {
          id: initial.id,
          customerId: req.user.userId,
        },
      });

      if (!current) {
        return { error: "not_found" };
      }

      if (current.status !== "CONFIRMED") {
        return { error: "not_confirmed" };
      }

      const consignment = await tx.consignment.findUnique({
        where: {
          id: current.consignmentId,
        },
        select: {
          agencyId: true,
          status: true,
        },
      });

      if (!consignment || !isBookableConsignmentStatus(consignment.status)) {
        return { error: "consignment_not_bookable" };
      }

      if (consignment.status === "OUT_FOR_DELIVERY") {
        return { error: "out_for_delivery" };
      }

      if (current.slotId === slotId) {
        return { error: "same_slot" };
      }

      await lockSlots(tx, [current.slotId, slotId]);

      const target = await tx.deliverySlot.findUnique({
        where: {
          id: slotId,
        },
        include: { agency: { select: { isActive: true } } },
      });

      if (!target || target.agencyId !== current.agencyId) {
        return { error: "slot_not_found" };
      }

      if (!target.isActive || !target.agency.isActive) {
        return { error: "slot_inactive" };
      }

      if (target.date.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10)) {
        return { error: "past_slot" };
      }

      const booked = await tx.booking.count({
        where: {
          slotId,
          status: "CONFIRMED",
        },
      });

      if (booked >= target.capacity) {
        return { error: "capacity_exhausted" };
      }

      const updated = await tx.booking.update({
        where: {
          id: current.id,
        },
        data: {
          slotId,
          slotDate: target.date,
          slotStartTime: target.startTime,
          slotEndTime: target.endTime,
        },
      });

      await addHistory(tx, updated, "RESCHEDULED", req.user.userId, current);

      return {
        booking: await tx.booking.findUnique({
          where: {
            id: updated.id,
          },
          include: bookingInclude,
        }),
      };
    });

    if (result.error === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (result.error === "out_for_delivery") {
      return res.status(409).json({
        success: false,
        message: OUT_FOR_DELIVERY_MESSAGE,
      });
    }

    if (result.error === "not_confirmed") {
      return res.status(409).json({
        success: false,
        message: "Only confirmed bookings can be rescheduled",
      });
    }

    if (result.error === "consignment_not_bookable") {
      return res.status(422).json({
        success: false,
        message: "Completed or cancelled consignments cannot be rescheduled",
      });
    }

    if (result.error === "same_slot") {
      return res.status(400).json({
        success: false,
        message: "Choose a different delivery slot to reschedule",
      });
    }

    if (result.error === "slot_not_found") {
      return res.status(404).json({
        success: false,
        message: "Delivery slot not found for this consignment's agency",
      });
    }

    if (result.error === "slot_inactive") {
      return res.status(422).json({
        success: false,
        message: "This delivery slot is inactive",
      });
    }

    if (result.error === "past_slot") {
      return res.status(422).json({
        success: false,
        message: "Past delivery slots cannot be booked",
      });
    }

    if (result.error === "capacity_exhausted") {
      return res.status(409).json({
        success: false,
        message: "Delivery slot capacity is exhausted",
      });
    }

    return res.status(200).json({
      success: true,
      data: bookingView(result.booking),
    });

  } catch (error) {
    if (isDatabaseConflict(error)) {
      return res.status(409).json({
        success: false,
        message: "Booking changed concurrently; reload and try again",
      });
    }

    return sendControllerError(res, next, error);
  }
}


export async function listAgencyBookings(req, res, next) {
  try {
    const filter = validateFilter(req.query);

    if (filter.error) {
      return res.status(400).json({
        success: false,
        message: filter.error,
      });
    }

    const where = {
      agencyId: req.agency.id,
      ...filter.where,
    };

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: [
        { slotDate: "asc" },
        { bookedAt: "desc" },
      ],
      include: bookingInclude,
    });

    return res.status(200).json({
      success: true,
      data: bookings.map(bookingView),
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function getAgencyBooking(req, res, next) {
  try {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: req.params.id,
        agencyId: req.agency.id,
      },
      include: bookingInclude,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: bookingView(booking),
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}
