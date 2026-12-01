import express from "express";
import authenticateToken from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { authorizeAgencyRoles } from "../middleware/agency.middleware.js";
import {
    createCustomerTicket, customerCloseTicket, customerReply, getCustomerTicket, getStaffTicket, listCustomerTickets,
    listStaffTickets, listSupportAgencies, listSupportAgents, staffReply, updateStaffTicket,
} from "../controllers/support.controller.js";

const router = express.Router();

// Customers only: agency staff tokens also carry the CUSTOMER platform role,
// so anyone signed in through an agency membership is refused here.
const customerOnly = [
    authenticateToken,
    authorizeRoles("CUSTOMER"),
    (req, res, next) => (req.user.agencyId
        ? res.status(403).json({ success: false, message: "Customer care requests are opened from a customer account" })
        : next()),
];
const agencyStaff = [authenticateToken, authorizeAgencyRoles("AGENCY_ADMIN", "DISPATCHER")];
const platformAdmin = [authenticateToken, authorizeRoles("PLATFORM_ADMIN")];

// Customer
router.get("/agencies", ...customerOnly, listSupportAgencies);
router.get("/tickets", ...customerOnly, listCustomerTickets);
router.post("/tickets", ...customerOnly, createCustomerTicket);
router.get("/tickets/:id", ...customerOnly, getCustomerTicket);
router.post("/tickets/:id/messages", ...customerOnly, customerReply);
router.post("/tickets/:id/close", ...customerOnly, customerCloseTicket);

// Agency customer care (scoped to the agency in the token)
router.get("/agency/tickets", ...agencyStaff, listStaffTickets);
router.get("/agency/agents", ...agencyStaff, listSupportAgents);
router.get("/agency/tickets/:id", ...agencyStaff, getStaffTicket);
router.post("/agency/tickets/:id/messages", ...agencyStaff, staffReply);
router.patch("/agency/tickets/:id", ...agencyStaff, updateStaffTicket);

// OnTime platform support (reads all, answers platform-level tickets)
router.get("/admin/tickets", ...platformAdmin, listStaffTickets);
router.get("/admin/tickets/:id", ...platformAdmin, getStaffTicket);
router.post("/admin/tickets/:id/messages", ...platformAdmin, staffReply);
router.patch("/admin/tickets/:id", ...platformAdmin, updateStaffTicket);

export default router;
