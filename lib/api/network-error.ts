import "server-only";

import { GATEWAY_NETWORK_CODES } from "@/lib/api/gateway-error-codes";

export { GATEWAY_NETWORK_CODES };

type SocketCause = { code?: string; address?: string; port?: number };

function socketCause(cause: unknown): SocketCause | undefined {
  if (!(cause instanceof Error) || !("cause" in cause)) return undefined;
  const raw = cause.cause;
  if (!raw || typeof raw !== "object") return undefined;
  return raw as SocketCause;
}

export function networkErrorCodeFromCause(cause: unknown): string {
  if (cause instanceof Error && cause.name === "TimeoutError") {
    return "ETIMEDOUT";
  }
  const nested = socketCause(cause);
  if (nested?.code) return nested.code;
  if (cause instanceof Error && cause.message.includes("UNABLE_TO_VERIFY_LEAF_SIGNATURE")) {
    return "UNABLE_TO_VERIFY_LEAF_SIGNATURE";
  }
  return "NETWORK_ERROR";
}

export function networkErrorMessageFromCause(
  cause: unknown,
  code: string,
  apiBaseUrl: string,
): string {
  const err = cause instanceof Error ? cause : null;
  const socket = socketCause(cause);
  const base = apiBaseUrl.replace(/\/$/, "");

  if (code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE") {
    return `TLS certificate verification failed for ${base}.`;
  }
  if (code === "ECONNREFUSED") {
    const target =
      socket?.address != null
        ? `${socket.address}${socket.port != null ? `:${socket.port}` : ""}`
        : base;
    return `Connection refused (${target}).`;
  }
  if (code === "ENOTFOUND") {
    const msg = err?.message?.trim();
    if (msg && msg !== "fetch failed") return msg;
    return `Host not found for ${base}.`;
  }
  if (
    code === "ETIMEDOUT" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "UND_ERR_HEADERS_TIMEOUT" ||
    err?.name === "TimeoutError"
  ) {
    const msg = err?.message?.trim();
    if (msg && msg !== "fetch failed") return msg;
    return `Timed out connecting to ${base}.`;
  }

  const msg = err?.message?.trim();
  if (msg && msg !== "fetch failed") return msg;
  return `Network error (${code}) for ${base}.`;
}

export function isGatewayNetworkCode(code: string, status: number): boolean {
  return status === 503 && GATEWAY_NETWORK_CODES.has(code);
}

/** TCP/DNS timeouts — retry once at the HTTP client; do not stack profile/session retries. */
export function isRetriableConnectFailure(code: string): boolean {
  return (
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "UND_ERR_HEADERS_TIMEOUT" ||
    code === "UND_ERR_SOCKET" ||
    code === "NETWORK_ERROR"
  );
}
