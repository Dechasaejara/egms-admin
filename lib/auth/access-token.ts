import { io } from "next/cache";

function decodeJwtPayload(token: string): { exp?: number } | null {
  const parts = token.split(".");
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded)) as { exp?: number };
  } catch {
    return null;
  }
}

/** Request-time clock — Cache Components forbids bare `Date.now()` during prerender. */
async function nowMs() {
  await io();
  return Date.now();
}

export function isAccessTokenExpired(token: string, leewaySeconds = 30) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now() + leewaySeconds * 1000;
}

/** RSC/DAL path — safe under Cache Components / Partial Prefetch. */
export async function isAccessTokenExpiredAsync(
  token: string,
  leewaySeconds = 30,
) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= (await nowMs()) + leewaySeconds * 1000;
}

/** True while the JWT is still within its exp (small clock-skew allowance). Sync for proxy. */
export function isAccessTokenUsable(token: string, skewSeconds = 5) {
  if (!token.trim()) return false;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 > Date.now() - skewSeconds * 1000;
}

/** RSC/DAL path — safe under Cache Components / Partial Prefetch. */
export async function isAccessTokenUsableAsync(
  token: string,
  skewSeconds = 5,
) {
  if (!token.trim()) return false;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 > (await nowMs()) - skewSeconds * 1000;
}

/** Nest/gateway validate JWT `exp` strictly — shared by proxy header + DAL outbound calls. */
export const GATEWAY_ACCESS_SKEW_SECONDS = 5;

export function accessValidForGateway(token: string) {
  return isAccessTokenUsable(token, GATEWAY_ACCESS_SKEW_SECONDS);
}

export async function accessValidForGatewayAsync(token: string) {
  return isAccessTokenUsableAsync(token, GATEWAY_ACCESS_SKEW_SECONDS);
}

export function safeRedirectPath(value: string | null | undefined) {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/login")) return "/";
  return value;
}
