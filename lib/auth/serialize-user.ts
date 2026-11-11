import type { AuthUser } from "@/lib/api/types";

/** RSC → client boundary: strip non-JSON values (e.g. BigInt) from gateway payloads. */
export function serializeAuthUser(user: AuthUser): AuthUser {
  return JSON.parse(
    JSON.stringify(user, (_key, value) => {
      if (typeof value === "bigint") return value.toString();
      return value;
    }),
  ) as AuthUser;
}
