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
  return hasPermission(user, "admin:system") || isPlatformAdmin(user);
}

/** Display-only — field officer user record (not a permission gate). */
export function profileIsFieldOfficer(user: AuthUser) {
  if (user.userType === "FIELD_OFFICER") return true;
  return codes(user).some((role) => role.includes("FIELD_OFFICER"));
}

/** docs/wave 10/10-super-admin.md — user administration */
export function canManageUsers(user: AuthUser) {
  return hasPermission(user, "user:manage") || isPlatformAdmin(user);
}

export function canCreateUsers(user: AuthUser) {
  return hasPermission(user, "user:create") || isPlatformAdmin(user);
}

export function canReadUsers(user: AuthUser) {
  return (
    hasPermission(user, "user:read") ||
    hasPermission(user, "user:create") ||
    hasPermission(user, "user:manage") ||
    isPlatformAdmin(user)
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
  return hasPermission(user, "uid:read") || isPlatformAdmin(user);
}

export function canCreateUid(user: AuthUser) {
  return hasPermission(user, "uid:create") || isPlatformAdmin(user);
}

export function canApproveUid(user: AuthUser) {
  return hasPermission(user, "uid:approve") || isPlatformAdmin(user);
}

export function canOrderStamps(user: AuthUser) {
  return hasPermission(user, "stamp:order") || isPlatformAdmin(user);
}

export function canReadStamps(user: AuthUser) {
  return (
    hasPermission(user, "stamp:read") ||
    canOrderStamps(user) ||
    isPlatformAdmin(user)
  );
}

export function canApproveStamps(user: AuthUser) {
  return hasPermission(user, "stamp:approve") || isPlatformAdmin(user);
}

export function canManageStamps(user: AuthUser) {
  return hasPermission(user, "stamp:manage") || isPlatformAdmin(user);
}

export function canHandleCompliance(user: AuthUser) {
  return (
    hasPermission(user, "compliance:read") ||
    hasPermission(user, "compliance:inspect") ||
    hasPermission(user, "compliance:enforce") ||
    isPlatformAdmin(user)
  );
}

export function canReadCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:read") || isPlatformAdmin(user);
}

export function canInspectCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:inspect") || isPlatformAdmin(user);
}

export function canEnforceCompliance(user: AuthUser) {
  return hasPermission(user, "compliance:enforce") || isPlatformAdmin(user);
}

/** docs/wave 7/24-device-monitor.md + 19-edge-and-integrations.md */
export function canReadFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:read") || isPlatformAdmin(user);
}

export function canManageFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:manage") || isPlatformAdmin(user);
}

export function canRegisterFactoryDevice(user: AuthUser) {
  return hasPermission(user, "factory-device:register") || isPlatformAdmin(user);
}

/** Monitor list/detail — same gate as `canReadFactoryDevice`. */
export function canReadDeviceMonitor(user: AuthUser) {
  return canReadFactoryDevice(user);
}

export function canManageFieldOfficers(user: AuthUser) {
  return (
    hasPermission(user, "field-officer:create") ||
    hasPermission(user, "field-officer:manage") ||
    isPlatformAdmin(user)
  );
}

export function canReadFieldOfficers(user: AuthUser) {
  return (
    hasPermission(user, "field-officer:read") ||
    hasPermission(user, "field-officer:create") ||
    hasPermission(user, "field-officer:manage") ||
    isPlatformAdmin(user)
  );
}

export function canReadOfficerDevices(user: AuthUser) {
  return hasPermission(user, "officer-device:read") || isPlatformAdmin(user);
}

export function canRegisterOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:register") || isPlatformAdmin(user);
}

export function canIssueOfficerEnrollmentToken(user: AuthUser) {
  return hasPermission(user, "officer-device:enroll") || isPlatformAdmin(user);
}

export function canReassignOfficerDevice(user: AuthUser) {
  return hasPermission(user, "officer-device:manage") || isPlatformAdmin(user);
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
  return hasPermission(user, "verification:configure") || isPlatformAdmin(user);
}

export function canReadVerificationAnalytics(user: AuthUser) {
  return hasPermission(user, "verification:analytics") || isPlatformAdmin(user);
}

export function canReadSearch(user: AuthUser) {
  return hasPermission(user, "search:read") || isPlatformAdmin(user);
}

export function canReadReports(user: AuthUser) {
  return hasPermission(user, "report:read") || isPlatformAdmin(user);
}

export function canReadNotifications(user: AuthUser) {
  return hasPermission(user, "notification:read") || isPlatformAdmin(user);
}

export function canManageNotifications(user: AuthUser) {
  return hasPermission(user, "notification:manage") || isPlatformAdmin(user);
}

export function canCreateReports(user: AuthUser) {
  return hasPermission(user, "report:create") || isPlatformAdmin(user);
}

export function canReadAnalytics(user: AuthUser) {
  return canReadReports(user);
}

/** docs/wave 7/03-facilities-and-products.md */
export function canCreateFacility(user: AuthUser) {
  return hasPermission(user, "facility:create") || isPlatformAdmin(user);
}

export function canReadFacility(user: AuthUser) {
  return hasPermission(user, "facility:read") || isPlatformAdmin(user);
}

export function canUpdateFacility(user: AuthUser) {
  return hasPermission(user, "facility:update") || isPlatformAdmin(user);
}

/** Approve, suspend, and close — seeded org_admin does not receive this. */
export function canApproveFacility(user: AuthUser) {
  return hasPermission(user, "facility:approve") || isPlatformAdmin(user);
}

/** docs/wave 7/03-facilities-and-products.md — products */
export function canCreateProduct(user: AuthUser) {
  return hasPermission(user, "product:create") || isPlatformAdmin(user);
}

export function canUpdateProduct(user: AuthUser) {
  return hasPermission(user, "product:update") || isPlatformAdmin(user);
}

/** Approve, reject, suspend, discontinue — seeded org_admin has `product:update` only. */
export function canApproveProduct(user: AuthUser) {
  return hasPermission(user, "product:approve") || isPlatformAdmin(user);
}

export function canReadProduct(user: AuthUser) {
  return (
    hasPermission(user, "product:read") ||
    canCreateProduct(user) ||
    canUpdateProduct(user) ||
    canApproveProduct(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:create") || isPlatformAdmin(user);
}

export function canReadProductionLine(user: AuthUser) {
  return (
    hasPermission(user, "production-line:read") ||
    canCreateProductionLine(user) ||
    canUpdateProductionLine(user) ||
    isPlatformAdmin(user)
  );
}

export function canUpdateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:update") || isPlatformAdmin(user);
}

export function canCreateProductionRun(user: AuthUser) {
  return hasPermission(user, "production-run:create") || isPlatformAdmin(user);
}

export function canUpdateProductionRun(user: AuthUser) {
  return hasPermission(user, "production-run:update") || isPlatformAdmin(user);
}

export function canReadProductionRun(user: AuthUser) {
  return (
    hasPermission(user, "production-run:read") ||
    canUpdateProductionRun(user) ||
    isPlatformAdmin(user)
  );
}

/** docs/wave 7/23-platform-mode.md */
export function canReadCipWindows(user: AuthUser) {
  return (
    hasPermission(user, "cip:read") ||
    hasPermission(user, "cip:submit") ||
    isPlatformAdmin(user)
  );
}

export function canSubmitCipWindows(user: AuthUser) {
  return hasPermission(user, "cip:submit") || isPlatformAdmin(user);
}

export function canReadMaintenanceWindows(user: AuthUser) {
  return (
    hasPermission(user, "maintenance:read") ||
    hasPermission(user, "maintenance:submit") ||
    isPlatformAdmin(user)
  );
}

export function canSubmitMaintenanceWindows(user: AuthUser) {
  return hasPermission(user, "maintenance:submit") || isPlatformAdmin(user);
}

export function canReadSchedules(user: AuthUser) {
  return canReadCipWindows(user) || canReadMaintenanceWindows(user);
}

export function canSubmitSchedules(user: AuthUser) {
  return canSubmitCipWindows(user) || canSubmitMaintenanceWindows(user);
}

export function canManageBroadcasts(user: AuthUser) {
  return hasPermission(user, "broadcast:manage") || isPlatformAdmin(user);
}

/** docs/wave 7/16-production-line-operations.md — printers on one line */
export function canReadLineDevice(user: AuthUser) {
  return (
    hasPermission(user, "line-device:read") ||
    canUpdateProductionLine(user) ||
    canOperateProductionLine(user) ||
    isPlatformAdmin(user)
  );
}

/** docs/wave 7/17-factory-print.md — pools and LINE profile drafts */
export function canManagePrintPool(user: AuthUser) {
  return hasPermission(user, "print-pool:manage") || isPlatformAdmin(user);
}

export function canReadPrintReconciliation(user: AuthUser) {
  return canReadFactoryDevice(user) || canManagePrintPool(user);
}

/** docs/wave 7/20-payments.md */
export function canReadPayments(user: AuthUser) {
  return hasPermission(user, "payment:read") || canManagePayments(user) || isPlatformAdmin(user);
}

export function canManagePayments(user: AuthUser) {
  return hasPermission(user, "payment:manage") || isPlatformAdmin(user);
}

/** docs/wave 7/21-stamp-reconciliation.md */
export function canReadStampReconciliation(user: AuthUser) {
  return (
    hasPermission(user, "reconciliation:read") ||
    canApproveStampReconciliation(user) ||
    isPlatformAdmin(user)
  );
}

export function canApproveStampReconciliation(user: AuthUser) {
  return hasPermission(user, "reconciliation:approve") || isPlatformAdmin(user);
}

export function canOperateProductionLine(user: AuthUser) {
  return hasPermission(user, "production-line:operate") || isPlatformAdmin(user);
}

export function canReadProductionBoard(user: AuthUser) {
  return (
    hasPermission(user, "production-line:read") ||
    canOperateProductionLine(user) ||
    canCreateProductionLine(user) ||
    canUpdateProductionLine(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateDistribution(user: AuthUser) {
  return hasPermission(user, "distribution:create") || isPlatformAdmin(user);
}

export function canUpdateDistribution(user: AuthUser) {
  return hasPermission(user, "distribution:update") || isPlatformAdmin(user);
}

export function canReadDistribution(user: AuthUser) {
  return (
    hasPermission(user, "distribution:read") ||
    canCreateDistribution(user) ||
    isPlatformAdmin(user)
  );
}

export function canCreateTrace(user: AuthUser) {
  return hasPermission(user, "trace:create") || isPlatformAdmin(user);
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