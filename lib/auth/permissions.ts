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
    isPlatformAdmin(user) ||
    isTaxAuthority(user) ||
    codes(user).some((role) => role.includes("ADMIN"))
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
