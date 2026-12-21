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

/** Seeded `super_admin` role — not broad `PLATFORM_ADMIN` userType alone. */
export function isSuperAdmin(user: AuthUser) {
  const roles = codes(user);
  return roles.some((role) => role === "SUPER_ADMIN" || role === "SUPERADMIN");
}

/** Super-admin checks in product UI (permissions still gate individual actions). */
export function isPlatformAdmin(user: AuthUser) {
  return isSuperAdmin(user);
}

/** egms-admin portal — only `super_admin` (dedicated Keycloak client / `admin` local login). */
export function canAccessAdminPortal(user: AuthUser) {
  return isSuperAdmin(user);
}

export function hasAdminSystem(user: AuthUser) {
  return hasPermission(user, "admin:system");
}

/** Display-only — field officer user record (not a permission gate). */
export function profileIsFieldOfficer(user: AuthUser) {
  if (user.userType === "FIELD_OFFICER") return true;
  return codes(user).some((role) => role.includes("FIELD_OFFICER"));
}

/** docs/wave 10/10-super-admin.md — user administration */
export function canManageUsers(user: AuthUser) {
  return hasPermission(user, "user:manage");
}

export function canCreateUsers(user: AuthUser) {
  return hasPermission(user, "user:create");
}

export function canReadUsers(user: AuthUser) {
  return (
    hasPermission(user, "user:read") ||
    hasPermission(user, "user:create") ||
    hasPermission(user, "user:manage")
  );
}

/** Admin audit + reference console routes — `admin:system`. */
export function canReadAdminAudit(user: AuthUser) {
  return hasAdminSystem(user);
}

export function canReviewRegistry(user: AuthUser) {
  return hasAdminSystem(user);
}

export function canReadUid(user: AuthUser) {
  return hasPermission(user, "uid:read");
}

export function canCreateUid(user: AuthUser) {
  return hasPermission(user, "uid:create");
}

export function canApproveUid(user: AuthUser) {
  return hasPermission(user, "uid:approve");
}

export function canOrderStamps(user: AuthUser) {
  return hasPermission(user, "stamp:order");
}

export function canReadStamps(user: AuthUser) {
  return (
    hasPermission(user, "stamp:read") ||
    canOrderStamps(user)
  );
}

export function canApproveStamps(user: AuthUser) {
  return hasPermission(user, "stamp:approve");
}

export function canManageStamps(user: AuthUser) {
  return hasPermission(user, "stamp:manage");
}

export function canHandleCompliance(user: AuthUser) {
  return (
    hasPermission(user, "compliance:read") ||
    hasPermission(user, "compliance:inspect") ||
    hasPermission(user, "compliance:enforce")
  );
}

export function canReadCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:read");
}

export function canInspectCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:inspect");
}

export function canEnforceCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:enforce");
}

/** docs/wave 7/24-device-monitor.md + 19-edge-and-integrations.md */
export function canReadFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:read");
}

export function canManageFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:manage");
}

export function canRegisterFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:register");
}

/** Monitor list/detail — same gate as `canReadFactoryDevice`. */
export function canReadDeviceMonitor(user: AuthUser) {
  return canReadFactoryDevice(user);
}

export function canCreateFieldOfficers(user: AuthUser) {
  return hasPermission(user, "field-officer:create");
}

export function canManageFieldOfficers(user: AuthUser) {
  return hasPermission(user, "field-officer:manage");
}

export function canReadFieldOfficers(user: AuthUser) {
  return (
    hasPermission(user, "field-officer:read") ||
    hasPermission(user, "field-officer:create") ||
    hasPermission(user, "field-officer:manage")
  );
}

export function canReadOfficerDevices(user: AuthUser) {
  return hasPermission(user, "officer-device:read");
}

export function canRegisterOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:register");
}

export function canIssueOfficerEnrollmentToken(user: AuthUser) {
  return hasPermission(user, "officer-device:enroll");
}

export function canReassignOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:manage");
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
  return hasPermission(user, "verification:configure");
}

export function canReadVerificationAnalytics(user: AuthUser) {
  return hasPermission(user, "verification:analytics");
}

export function canReadSearch(user: AuthUser) {
  return hasPermission(user, "search:read");
}

export function canReadReports(user: AuthUser) {
  return hasPermission(user, "report:read");
}

export function canReadNotifications(user: AuthUser) {
  return hasPermission(user, "notification:read");
}

export function canManageNotifications(user: AuthUser) {
  return hasPermission(user, "notification:manage");
}

export function canCreateReports(user: AuthUser) {
  return hasPermission(user, "report:create");
}

export function canReadAnalytics(user: AuthUser) {
  return canReadReports(user);
}

/** docs/wave 7/03-facilities-and-products.md */
export function canCreateFacility(user: AuthUser) {
  return hasPermission(user, "facility:create");
}

export function canReadFacility(user: AuthUser) {
  return hasPermission(user, "facility:read");
}

export function canUpdateFacility(user: AuthUser) {
  return hasPermission(user, "facility:update");
}

/** Approve, suspend, and close — seeded org_admin does not receive this. */
export function canApproveFacility(user: AuthUser) {
  return hasPermission(user, "facility:approve");
}

/** docs/wave 7/03-facilities-and-products.md — products */
export function canCreateProduct(user: AuthUser) {
  return hasPermission(user, "product:create");
}

export function canUpdateProduct(user: AuthUser) {
  return hasPermission(user, "product:update");
}

/** Approve, reject, suspend, discontinue — seeded org_admin has `product:update` only. */
export function canApproveProduct(user: AuthUser) {
  return hasPermission(user, "product:approve");
}

export function canReadProduct(user: AuthUser) {
  return (
    hasPermission(user, "product:read") ||
    canCreateProduct(user) ||
    canUpdateProduct(user) ||
    canApproveProduct(user)
  );
}

export function canCreateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:create");
}

export function canReadProductionLine(user: AuthUser) {
  return (
    hasPermission(user, "production-line:read") ||
    canCreateProductionLine(user) ||
    canUpdateProductionLine(user)
  );
}

export function canUpdateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:update");
}

export function canCreateProductionRun(user: AuthUser) {
  return hasPermission(user, "production-run:create");
}

export function canUpdateProductionRun(user: AuthUser) {
  return hasPermission(user, "production-run:update");
}

export function canReadProductionRun(user: AuthUser) {
  return (
    hasPermission(user, "production-run:read") ||
    canUpdateProductionRun(user)
  );
}

/** docs/wave 7/23-platform-mode.md */
export function canReadCipWindows(user: AuthUser) {
  return (
    hasPermission(user, "cip:read") ||
    hasPermission(user, "cip:submit")
  );
}

export function canSubmitCipWindows(user: AuthUser) {
  return hasPermission(user, "cip:submit");
}

export function canReadMaintenanceWindows(user: AuthUser) {
  return (
    hasPermission(user, "maintenance:read") ||
    hasPermission(user, "maintenance:submit")
  );
}

export function canSubmitMaintenanceWindows(user: AuthUser) {
  return hasPermission(user, "maintenance:submit");
}

export function canReadSchedules(user: AuthUser) {
  return canReadCipWindows(user) || canReadMaintenanceWindows(user);
}

export function canSubmitSchedules(user: AuthUser) {
  return canSubmitCipWindows(user) || canSubmitMaintenanceWindows(user);
}

export function canManageBroadcasts(user: AuthUser) {
  return hasPermission(user, "broadcast:manage");
}

/** docs/wave 7/16-production-line-operations.md — printers on one line */
export function canReadLineDevice(user: AuthUser) {
  return (
    hasPermission(user, "line-device:read") ||
    canUpdateProductionLine(user) ||
    canOperateProductionLine(user)
  );
}

/** docs/wave 7/17-factory-print.md — pools and LINE profile drafts */
export function canManagePrintPool(user: AuthUser) {
  return hasPermission(user, "print-pool:manage");
}

export function canReadPrintReconciliation(user: AuthUser) {
  return canReadFactoryDevice(user) || canManagePrintPool(user);
}

/** docs/wave 7/20-payments.md */
export function canReadPayments(user: AuthUser) {
  return hasPermission(user, "payment:read") || canManagePayments(user);
}

export function canManagePayments(user: AuthUser) {
  return hasPermission(user, "payment:manage");
}

/** docs/wave 7/21-stamp-reconciliation.md */
export function canReadStampReconciliation(user: AuthUser) {
  return (
    hasPermission(user, "reconciliation:read") ||
    canApproveStampReconciliation(user)
  );
}

export function canApproveStampReconciliation(user: AuthUser) {
  return hasPermission(user, "reconciliation:approve");
}

export function canOperateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:operate");
}

export function canReadProductionBoard(user: AuthUser) {
  return (
    hasPermission(user, "production-line:read") ||
    canOperateProductionLine(user) ||
    canCreateProductionLine(user) ||
    canUpdateProductionLine(user)
  );
}

export function canCreateDistribution(user: AuthUser) {
  return hasPermission(user, "distribution:create");
}

export function canUpdateDistribution(user: AuthUser) {
  return hasPermission(user, "distribution:update");
}

export function canReadDistribution(user: AuthUser) {
  return (
    hasPermission(user, "distribution:read") ||
    canCreateDistribution(user)
  );
}

export function canCreateTrace(user: AuthUser) {
  return hasPermission(user, "trace:create");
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

export function canReadOrganization(user: AuthUser) {
  return hasPermission(user, "organization:read");
}

export function canCreateOrganization(user: AuthUser) {
  return hasPermission(user, "organization:create");
}

export function canUpdateOrganization(user: AuthUser) {
  return hasPermission(user, "organization:update");
}

export function canApproveOrganization(user: AuthUser) {
  return hasPermission(user, "organization:approve");
}

export function canManageOrganizationMembers(user: AuthUser) {
  return hasPermission(user, "organization:member");
}

export function canReadLicense(user: AuthUser) {
  return hasPermission(user, "license:read");
}

export function canCreateLicense(user: AuthUser) {
  return hasPermission(user, "license:create");
}

export function canApproveLicense(user: AuthUser) {
  return hasPermission(user, "license:approve");
}

/** National org filter — cross-tenant claims, not role names. */
export function needsOrganizationScopePicker(user: AuthUser) {
  return (
    isPlatformAdmin(user) ||
    hasAdminSystem(user) ||
    canManagePayments(user) ||
    canApproveStampReconciliation(user) ||
    canManageFactoryDevice(user)
  );
}