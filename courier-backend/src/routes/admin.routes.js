import express from "express";
import authenticateToken from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import {
    addAgencyServiceAreas, createAgency, deleteAgency, deleteCustomer, getAgency, getCoverage, getCustomer,
    getPlatformOverview, listAgencies, listAllBookings, listAllConsignments, listAuditLogs, listCustomers,
    setAgencyStatus, setCustomerStatus, updateAgency,
} from "../controllers/admin.controller.js";

// Platform admin console API. Every route requires a PLATFORM_ADMIN token.
const router = express.Router();
router.use(authenticateToken, authorizeRoles("PLATFORM_ADMIN"));

router.get("/overview", getPlatformOverview);

router.get("/agencies", listAgencies);
router.post("/agencies", createAgency);
router.get("/agencies/:id", getAgency);
router.patch("/agencies/:id", updateAgency);
router.patch("/agencies/:id/status", setAgencyStatus);
router.delete("/agencies/:id", deleteAgency);
router.post("/agencies/:id/service-areas", addAgencyServiceAreas);

router.get("/customers", listCustomers);
router.get("/customers/:id", getCustomer);
router.patch("/customers/:id/status", setCustomerStatus);
router.delete("/customers/:id", deleteCustomer);

router.get("/consignments", listAllConsignments);
router.get("/bookings", listAllBookings);
router.get("/coverage", getCoverage);
router.get("/audit-logs", listAuditLogs);

export default router;
