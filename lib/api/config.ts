/** Nest EGMS REST base URL (`…/api/v1`), server-side fetch. */
export function getApiBaseUrl(): string {
  const base =
    process.env.EGMS_API_SERVER_URL?.trim() ||
    process.env.EGMS_API_BASE_URL?.trim();
  if (base) return base.replace(/\/$/, "");

  const target = process.env.EGMS_API_PROXY_TARGET?.trim().replace(/\/$/, "");
  if (target) return `${target}/api/v1`;

  throw new Error(
    "Set EGMS_API_SERVER_URL in .env.local (e.g. http://102.203.227.98:3000/api/v1).",
  );
}
