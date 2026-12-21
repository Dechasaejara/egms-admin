/** Keycloak-safe login id — docs examples: `john.doe`, `officer.abebe`. No spaces. */
const EGMS_USERNAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,63}$/;

export function isValidEgmsUsername(value: string): boolean {
  return EGMS_USERNAME.test(value.trim());
}
