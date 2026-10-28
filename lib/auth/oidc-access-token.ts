/** EGMS API audience (resource server) — not a browser client id (auth.md). */
export const EGMS_API_AUDIENCE = "egms-web";

export const EGMS_PORTAL_CLIENT_IDS = [
  "egms-tax",
  "egms-org",
  "egms-admin",
] as const;

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isLikelyIdToken(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (payload.typ === "ID") return true;
  if (typeof payload.nonce === "string" && payload.scope === undefined) return true;
  return false;
}

function audienceList(payload: Record<string, unknown>): string[] {
  const aud = payload.aud;
  if (Array.isArray(aud)) return aud.filter((v): v is string => typeof v === "string");
  if (typeof aud === "string") return [aud];
  return [];
}

/** Tax portal parity: access token for EGMS, never ID token (auth.md). */
export function isEgmsBearerAccessToken(token: string): boolean {
  if (!token.trim()) return false;
  if (isLikelyIdToken(token)) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return true;
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  const aud = audienceList(payload);
  if (aud.includes(EGMS_API_AUDIENCE)) return true;
  const azp = payload.azp;
  if (typeof azp === "string" && (EGMS_PORTAL_CLIENT_IDS as readonly string[]).includes(azp)) {
    return true;
  }
  return false;
}

export function assertEgmsBearerToken(accessToken: string): void {
  if (!accessToken.trim()) {
    throw new Error("MISSING_ACCESS_TOKEN");
  }
  if (isLikelyIdToken(accessToken)) {
    throw new Error("ID_TOKEN_NOT_ALLOWED");
  }
  if (!isEgmsBearerAccessToken(accessToken)) {
    throw new Error("INVALID_EGMS_ACCESS_TOKEN");
  }
}
