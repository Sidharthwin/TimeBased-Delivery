import prisma from "../config/database.js";

export const DEACTIVATED_MESSAGE = "This account has been deactivated. Please contact OnTime support.";
export const AGENCY_INACTIVE_MESSAGE = "Your courier agency is currently deactivated on OnTime. Please contact OnTime support.";

// Decides whether a user who proved their identity may sign in, and which
// agency memberships count. Run it only AFTER the password / Google check so
// it never reveals anything about accounts to someone without credentials.
// Returns { error: { status, message } } or { activeMemberships }.
export async function checkAccountAccess(user) {
    if (user.deletedAt || !user.isActive) {
        return { error: { status: 403, message: DEACTIVATED_MESSAGE } };
    }

    const memberships = await prisma.agencyUser.findMany({
        where: { userId: user.id },
        select: { agencyId: true, role: true, isActive: true, agency: { select: { isActive: true } } }
    });
    const activeMemberships = memberships
        .filter((m) => m.isActive && m.agency.isActive)
        .map(({ agencyId, role }) => ({ agencyId, role }));

    if (user.platformRole !== "PLATFORM_ADMIN" && memberships.length > 0 && activeMemberships.length === 0) {
        // Staff whose own membership is fine but whose agency was switched off.
        if (memberships.some((m) => m.isActive && !m.agency.isActive)) {
            return { error: { status: 403, message: AGENCY_INACTIVE_MESSAGE } };
        }
        return { error: { status: 401, message: "Account access is inactive" } };
    }

    return { activeMemberships };
}
