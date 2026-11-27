// Maps backend roles to frontend "app roles" and their home dashboards.
//
// The backend has two layers:
//   user.role          -> PlatformRole: CUSTOMER | PLATFORM_ADMIN
//   user.agency.role   -> AgencyRole:   AGENCY_ADMIN | DISPATCHER | DELIVERY_WORKER
// An active agency membership takes priority over the platform role.

export const APP_ROLES = {
  CUSTOMER: "customer",
  WORKER: "worker",
  AGENCY: "agency",
  ADMIN: "admin",
};

export const HOME_PATHS = {
  [APP_ROLES.CUSTOMER]: "/customer",
  [APP_ROLES.WORKER]: "/worker",
  [APP_ROLES.AGENCY]: "/agency",
  [APP_ROLES.ADMIN]: "/admin",
};

export function getAppRole(user) {
  if (!user) return null;

  if (user.role === "PLATFORM_ADMIN") return APP_ROLES.ADMIN;

  const agencyRole = user.agency?.role;
  if (agencyRole === "DELIVERY_WORKER") return APP_ROLES.WORKER;
  if (agencyRole === "AGENCY_ADMIN" || agencyRole === "DISPATCHER") return APP_ROLES.AGENCY;

  return APP_ROLES.CUSTOMER;
}

export function getHomePath(user) {
  const role = getAppRole(user);
  return role ? HOME_PATHS[role] : "/login";
}
