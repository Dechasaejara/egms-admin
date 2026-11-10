import type { AuthUser } from "@/lib/api/types";

export function roleCodes(user: AuthUser): string[] {
  return (user.roles ?? []).map((role) =>
    typeof role === "string" ? role : (role.code ?? role.name ?? role.id),
  );
}

export function displayName(user: AuthUser) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return name || user.username || user.email;
}

export function initials(user: AuthUser) {
  const source = displayName(user).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || "?";
}

function codes(user: AuthUser) {
  return roleCodes(user).map((role) => role.toUpperCase());
}

function permissions(user: AuthUser) {
  return (user.permissions ?? []).map((item) => item.toLowerCase());
}

function hasPermission(user: AuthUser, permission: string) {
  const list = permissions(user);
  return list.includes(permission.toLowerCase()) || list.includes("*");
}

export function isPlatformAdmin(user: AuthUser) {
  const roles = codes(user);
  return (
    user.userType === "PLATFORM_ADMIN" ||
    roles.some((role) => role.includes("SUPER_ADMIN") || role === "SUPERADMIN")
  );
}

/** egms-admin portal — only seeded super_admin (Admin Portal / egms-admin Keycloak client). */
export function canAccessAdminPortal(user: AuthUser) {
  return isPlatformAdmin(user);
}

export function hasAdminSystem(user: AuthUser) {
  return hasPermission(user, "admin:system") || isPlatformAdmin(user);
}

export function isTaxAuthority(user: AuthUser) {
  const roles = codes(user);
  return (
    user.userType === "TAX_AUTHORITY" ||
    roles.some((role) => role.includes("TAX") || role.includes("AUTHORITY"))
  );
}

export function isOrganizationUser(user: AuthUser) {
  const roles = codes(user);
  return (
    user.userType === "ORGANIZATION_USER" ||
    roles.some((role) => role.includes("ORG"))
  );
}

export function canManageUsers(user: AuthUser) {
  return (
    hasPermission(user, "user:manage") ||
    isPlatformAdmin(user) ||
    isTaxAuthority(user) ||
    codes(user).some((role) => role.includes("ADMIN"))
  );
}

export function canReadUsers(user: AuthUser) {
  return (
    hasPermission(user, "user:read") ||
    hasPermission(user, "user:manage") ||
    canManageUsers(user)
  );
}

export function canReviewRegistry(user: AuthUser) {
  return canManageUsers(user) || isTaxAuthority(user);
}

export function canReadUid(user: AuthUser) {
  return hasPermission(user, "uid:read") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canCreateUid(user: AuthUser) {
  return hasPermission(user, "uid:create") || isPlatformAdmin(user);
}

export function canApproveUid(user: AuthUser) {
  return hasPermission(user, "uid:approve") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canOrderStamps(user: AuthUser) {
  return (
    hasPermission(user, "stamp:order") ||
    isOrganizationUser(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadStamps(user: AuthUser) {
  return (
    hasPermission(user, "stamp:read") ||
    canOrderStamps(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canApproveStamps(user: AuthUser) {
  return hasPermission(user, "stamp:approve") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canManageStamps(user: AuthUser) {
  return hasPermission(user, "stamp:manage") || isPlatformAdmin(user);
}

export function canHandleCompliance(user: AuthUser) {
  return (
    hasPermission(user, "compliance:read") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user) ||
    user.userType === "FIELD_OFFICER"
  );
}

export function canReadCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:read") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canInspectCompliance(user: AuthUser) {
  return (
    hasPermission(user, "compliance:inspect") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user) ||
    user.userType === "FIELD_OFFICER"
  );
}

export function canEnforceCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:enforce") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function isFieldOfficer(user: AuthUser) {
  const roles = codes(user);
  return user.userType === "FIELD_OFFICER" || roles.some((role) => role.includes("FIELD_OFFICER"));
}

/** docs/update 11/24-device-monitor.md — field_officer gets 403 even with stamp:read */
export function canReadDeviceMonitor(user: AuthUser) {
  if (
    isFieldOfficer(user) &&
    !isPlatformAdmin(user) &&
    !isTaxAuthority(user)
  ) {
    return false;
  }
  return canReadStamps(user);
}

export function canManageFieldOfficers(user: AuthUser) {
  return (
    hasPermission(user, "field-officer:create") ||
    hasPermission(user, "field-officer:manage") ||
    hasAdminSystem(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

function officerDeviceOperator(user: AuthUser) {
  return hasAdminSystem(user) || isPlatformAdmin(user) || isTaxAuthority(user);
}

export function canReadFieldOfficers(user: AuthUser) {
  return (
    hasPermission(user, "field-officer:read") ||
    hasPermission(user, "field-officer:create") ||
    hasPermission(user, "field-officer:manage") ||
    officerDeviceOperator(user)
  );
}

export function canReadOfficerDevices(user: AuthUser) {
  return hasPermission(user, "officer-device:read") || officerDeviceOperator(user);
}

export function canRegisterOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:register") || officerDeviceOperator(user);
}

export function canIssueOfficerEnrollmentToken(user: AuthUser) {
  return hasPermission(user, "officer-device:enroll") || officerDeviceOperator(user);
}

export function canReassignOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:manage") || officerDeviceOperator(user);
}

export function canAccessOfficerDevicesNav(user: AuthUser) {
  return (
    canReadOfficerDevices(user) ||
    canRegisterOfficerDevice(user) ||
    canIssueOfficerEnrollmentToken(user) ||
    canReassignOfficerDevice(user)
  );
}

export function canConfigureVerification(user: AuthUser) {
  return (
    hasPermission(user, "verification:configure") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadVerificationAnalytics(user: AuthUser) {
  return (
    hasPermission(user, "verification:analytics") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadSearch(user: AuthUser) {
  return (
    hasPermission(user, "search:read") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadReports(user: AuthUser) {
  return hasPermission(user, "report:read") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canReadNotifications(user: AuthUser) {
  return (
    hasPermission(user, "notification:read") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user) ||
    isOrganizationUser(user) ||
    isFieldOfficer(user)
  );
}

export function canManageNotifications(user: AuthUser) {
  return (
    hasPermission(user, "notification:manage") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateReports(user: AuthUser) {
  return hasPermission(user, "report:create") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canReadAnalytics(user: AuthUser) {
  return canReadReports(user);
}

export function canApproveFacility(user: AuthUser) {
  return isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canCreateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:create") || isPlatformAdmin(user);
}

export function canUpdateProductionLine(user: AuthUser) {
  return (
    hasPermission(user, "production-line:update") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateProductionRun(user: AuthUser) {
  return hasPermission(user, "production-run:create") || isPlatformAdmin(user);
}

export function canUpdateProductionRun(user: AuthUser) {
  return (
    hasPermission(user, "production-run:update") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadProductionRun(user: AuthUser) {
  return (
    hasPermission(user, "production-run:read") ||
    canUpdateProductionRun(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function isOrgAdmin(user: AuthUser) {
  return codes(user).some(
    (role) => role.includes("ORG_ADMIN") || role === "ORGANIZATION_ADMIN",
  );
}

export function canReadSchedules(user: AuthUser) {
  return (
    hasPermission(user, "cip:read") ||
    hasPermission(user, "cip:submit") ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user) ||
    isOrgAdmin(user)
  );
}

export function canSubmitSchedules(user: AuthUser) {
  return (
    hasPermission(user, "cip:submit") ||
    isPlatformAdmin(user) ||
    isOrgAdmin(user)
  );
}

export function canManageBroadcasts(user: AuthUser) {
  return hasPermission(user, "broadcast:manage") || isTaxAuthority(user) || isPlatformAdmin(user);
}

export function canOperateProductionLine(user: AuthUser) {
  return (
    hasPermission(user, "production-line:operate") ||
    isPlatformAdmin(user) ||
    roleCodes(user).some((role) => role.toUpperCase().includes("ORG_ADMIN"))
  );
}

export function canReadProductionBoard(user: AuthUser) {
  return (
    hasPermission(user, "production-line:read") ||
    canOperateProductionLine(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user) ||
    isOrganizationUser(user)
  );
}

export function canCreateDistribution(user: AuthUser) {
  return (
    hasPermission(user, "distribution:create") ||
    isOrgAdmin(user) ||
    isPlatformAdmin(user)
  );
}

export function canUpdateDistribution(user: AuthUser) {
  return (
    hasPermission(user, "distribution:update") ||
    isOrgAdmin(user) ||
    isPlatformAdmin(user)
  );
}

export function canReadDistribution(user: AuthUser) {
  return (
    hasPermission(user, "distribution:read") ||
    canCreateDistribution(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateTrace(user: AuthUser) {
  return (
    hasPermission(user, "trace:create") ||
    isOrgAdmin(user) ||
    isTaxAuthority(user) ||
    isPlatformAdmin(user)
  );
}

export function canUpdateTrace(user: AuthUser) {
  return (
    hasPermission(user, "trace:update") ||
    canCreateTrace(user)
  );
}

export function canReadTrace(user: AuthUser) {
  return (
    hasPermission(user, "trace:read") ||
    canCreateTrace(user)
  );
}

/** Header org scope picker — cross-tenant oversight roles only. */
export function needsOrganizationScopePicker(user: AuthUser) {
  return isPlatformAdmin(user) || isTaxAuthority(user);
}
