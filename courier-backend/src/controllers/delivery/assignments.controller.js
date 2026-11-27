
import prisma from "../../config/database.js";

import {
  CONSIGNMENT_TERMINAL_STATUSES,
  isDatabaseConflict,
  isUuid,
  lockConsignment,
  sendControllerError,
} from "./shared.js";

const assignmentInclude = {
  employee: {
    select: {
      id: true,
      name: true,
    },
  },

  consignment: {
    select: {
      id: true,
      trackingNumber: true,
      status: true,
      receiverName: true,
      receiverPhone: true,
      receiverAddress: true,
      receiverPostalCode: true,
      packageDescription: true,
    },
  },
};

export async function assignWorker(req, res, next) {
  try {
    const { consignmentId } = req.params;
    const { employeeId } = req.body ?? {};

    if (!isUuid(consignmentId) || !isUuid(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Valid consignmentId and employeeId are required",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      if (!await lockConsignment(tx, consignmentId)) {
        return null;
      }

      const consignment = await tx.consignment.findFirst({
        where: {
          id: consignmentId,
          agencyId: req.agency.id,
        },
        select: {
          id: true,
          agencyId: true,
          status: true,
        },
      });

      if (!consignment) {
        return null;
      }

      if (CONSIGNMENT_TERMINAL_STATUSES.includes(consignment.status)) {
        return { error: "terminal" };
      }

      const membership = await tx.agencyUser.findFirst({
        where: {
          userId: employeeId,
          agencyId: req.agency.id,
          role: "DELIVERY_WORKER",
          isActive: true,
        },
        select: {
          userId: true,
        },
      });

      if (!membership) {
        return { error: "membership" };
      }

      const current = await tx.deliveryAssignment.findFirst({
        where: {
          consignmentId,
          isActive: true,
        },
      });

      if (current?.employeeId === employeeId) {
        return {
          assignment: await tx.deliveryAssignment.findUnique({
            where: { id: current.id },
            include: assignmentInclude,
          }),
          created: false,
        };
      }

      if (current) {
        await tx.deliveryAssignment.update({
          where: { id: current.id },
          data: {
            isActive: false,
            unassignedAt: new Date(),
          },
        });
      }

      const created = await tx.deliveryAssignment.create({
        data: {
          consignmentId,
          employeeId,
          agencyId: req.agency.id,
          assignedById: req.user.userId,
        },
        include: assignmentInclude,
      });

      return {
        assignment: created,
        created: true,
      };
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Consignment not found in this agency",
      });
    }

    if (result.error === "terminal") {
      return res.status(422).json({
        success: false,
        message: "Completed or cancelled consignments cannot be assigned",
      });
    }

    if (result.error === "membership") {
      return res.status(422).json({
        success: false,
        message: "The selected user is not an active delivery worker in this agency",
      });
    }

    return res.status(result.created ? 201 : 200).json({
      success: true,
      data: result.assignment,
    });

  } catch (error) {
    if (isDatabaseConflict(error)) {
      return res.status(409).json({
        success: false,
        message: "Consignment already has an active assignment",
      });
    }

    return sendControllerError(res, next, error);
  }
}


export async function listAgencyAssignments(req, res, next) {
  try {
    const { active } = req.query;

    if (active !== undefined && !["true", "false"].includes(active)) {
      return res.status(400).json({
        success: false,
        message: "active must be true or false",
      });
    }

    const assignments = await prisma.deliveryAssignment.findMany({
      where: {
        agencyId: req.agency.id,
        ...(active === undefined
          ? {}
          : { isActive: active === "true" }),
      },
      orderBy: {
        assignedAt: "desc",
      },
      include: assignmentInclude,
    });

    return res.status(200).json({
      success: true,
      data: assignments,
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function getAgencyAssignment(req, res, next) {
  try {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    const assignment = await prisma.deliveryAssignment.findFirst({
      where: {
        id: req.params.id,
        agencyId: req.agency.id,
      },
      include: assignmentInclude,
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment,
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function listWorkerAssignments(req, res, next) {
  try {
    const assignments = await prisma.deliveryAssignment.findMany({
      where: {
        employeeId: req.user.userId,
        agencyId: req.agency.id,
      },
      orderBy: {
        assignedAt: "desc",
      },
      include: assignmentInclude,
    });

    return res.status(200).json({
      success: true,
      data: assignments,
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}


export async function getWorkerAssignment(req, res, next) {
  try {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    const assignment = await prisma.deliveryAssignment.findFirst({
      where: {
        id: req.params.id,
        employeeId: req.user.userId,
        agencyId: req.agency.id,
      },
      include: assignmentInclude,
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment,
    });

  } catch (error) {
    return sendControllerError(res, next, error);
  }
}
