import prisma from "../config/database.js";

// Record who did what. Pass the transaction client when the change itself runs
// in a transaction so the log entry commits (or rolls back) with it.
// `req.user` carries the actor; actorRole is the platform or agency role.
export function recordAudit(req, { action, entityType, entityId = null, summary, metadata }, client = prisma) {
    return client.auditLog.create({
        data: {
            actorId: req.user?.userId ?? null,
            actorRole: req.user?.agencyRole || req.user?.role || "SYSTEM",
            action,
            entityType,
            entityId: entityId ? String(entityId) : null,
            summary: String(summary).slice(0, 500),
            metadata: metadata ?? undefined,
        },
    });
}
