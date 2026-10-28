/** Platform roles the API rejects with 409 if marked organizational. */
const NON_ORGANIZATIONAL_ROLE_CODES = new Set([
  "super_admin",
  "tax_authority",
  "field_officer",
]);

export function organizationalRoleAllowed(code: string) {
  return !NON_ORGANIZATIONAL_ROLE_CODES.has(code.trim().toLowerCase());
}

export function keepsAdminSystem(code: string) {
  return code.trim().toLowerCase() === "super_admin";
}
