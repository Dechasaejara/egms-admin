import type { AuthTokens } from "@/lib/api/types";

export function normalizeTokens(
  payload: { tokens?: AuthTokens } & Partial<AuthTokens>,
): AuthTokens | null {
  const nested = payload.tokens;
  const accessToken = nested?.accessToken ?? payload.accessToken;
  const refreshToken = nested?.refreshToken ?? payload.refreshToken;
  const expiresIn = nested?.expiresIn ?? payload.expiresIn ?? 900;
  const tokenType = nested?.tokenType ?? payload.tokenType ?? "Bearer";
  if (!accessToken) return null;
  return {
    accessToken,
    refreshToken: refreshToken ?? "",
    expiresIn,
    tokenType,
  };
}

export function normalizeLoginTokens(payload: unknown): AuthTokens | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  if (record.tokens) {
    return normalizeTokens(record as { tokens?: AuthTokens } & Partial<AuthTokens>);
  }
  if (record.data && typeof record.data === "object") {
    return normalizeLoginTokens(record.data);
  }
  return normalizeTokens(record as { tokens?: AuthTokens } & Partial<AuthTokens>);
}
