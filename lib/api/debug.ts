import "server-only";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type KeycloakDebugRecord,
  keycloakDebugLoggingEnabled,
  logKeycloakToConsole,
  parseKeycloakRequestBody,
  parseKeycloakResponseLog,
  redactKeycloakUrl,
} from "@/lib/auth/keycloak-debug-log";

export type { KeycloakDebugRecord };
export {
  parseKeycloakRequestBody,
  parseKeycloakResponseLog,
  redactKeycloakUrl,
} from "@/lib/auth/keycloak-debug-log";

const DEBUG_DIR = join(process.cwd(), ".debug");
const REQUEST_LOG = join(DEBUG_DIR, "api-requests.ndjson");
const KEYCLOAK_REQUEST_LOG = join(DEBUG_DIR, "keycloak-requests.ndjson");

const SENSITIVE_KEY_RE =
  /^(access_?token|refresh_?token|id_?token|mfa_?token|device_?key|enrollment_?token|password|secret|client_?secret|authorization)$/i;

function isDev() {
  return process.env.NODE_ENV === "development";
}

/** Development console logs — on by default; set EGMS_API_DEBUG_LOG=0 to disable. */
function debugLogToConsole() {
  if (!isDev()) return false;
  const flag = process.env.EGMS_API_DEBUG_LOG?.trim();
  if (flag === "0" || flag === "false") return false;
  return true;
}

function debugWriteFiles() {
  return isDev() && process.env.EGMS_API_DEBUG_FILE === "1";
}

export function debugLoggingActive() {
  return debugLogToConsole() || debugWriteFiles();
}

export type ApiDebugRecord = {
  at: string;
  method: string;
  path: string;
  url: string;
  status: number;
  ok: boolean;
  request: {
    query: Record<string, string | number | undefined | null> | null;
    body: unknown;
  };
  response: unknown;
  statusText?: string;
  errorCode?: string;
  errorMessage?: string;
};

export function redactDebugPayload(value: unknown): unknown {
  return redactDeep(value, 0);
}

function redactDeep(value: unknown, depth: number): unknown {
  if (depth > 12) return "[max-depth]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    if (value.length > 80 && /^[A-Za-z0-9._\-+/=]+$/.test(value)) {
      return `${value.slice(0, 8)}…[redacted:${value.length}]`;
    }
    return value;
  }
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactDeep(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_RE.test(key.trim())) {
      out[key] = "[redacted]";
      continue;
    }
    out[key] = redactDeep(item, depth + 1);
  }
  return out;
}

export function stringifyJson(value: unknown, space?: number) {
  return JSON.stringify(
    value,
    (_key, item) => (typeof item === "bigint" ? item.toString() : item),
    space,
  );
}

/** One gateway round-trip — redacted; server-only (terminal / .debug in development). */
export async function logApiRequest(record: ApiDebugRecord) {
  if (!debugLoggingActive()) return;
  const safe = redactDebugPayload(record) as ApiDebugRecord;
  const headline = `${safe.method} ${safe.path} → ${safe.status}${safe.ok ? "" : " !"}`;

  if (debugLogToConsole()) {
    console.log(`[egms api] ${headline}`);
    console.log(stringifyJson(safe, 2));
  }

  if (!debugWriteFiles()) return;
  try {
    await mkdir(DEBUG_DIR, { recursive: true });
    await appendFile(REQUEST_LOG, `${stringifyJson(safe)}\n`, "utf8");
    await writeFile(
      join(DEBUG_DIR, "last-request.json"),
      `${stringifyJson(safe, 2)}\n`,
      "utf8",
    );
  } catch {
    return;
  }
}

/** Keycloak proxy — redacted console + optional .debug files (Node route handlers). */
export async function logKeycloakRequest(record: KeycloakDebugRecord) {
  if (!debugLoggingActive() && !keycloakDebugLoggingEnabled()) return;
  logKeycloakToConsole(record);

  if (!debugWriteFiles()) return;
  const safe = {
    ...record,
    upstreamUrl: redactKeycloakUrl(record.upstreamUrl),
  };
  try {
    await mkdir(DEBUG_DIR, { recursive: true });
    await appendFile(KEYCLOAK_REQUEST_LOG, `${stringifyJson(redactDebugPayload(safe))}\n`, "utf8");
    await writeFile(
      join(DEBUG_DIR, "last-keycloak-request.json"),
      `${stringifyJson(redactDebugPayload(safe), 2)}\n`,
      "utf8",
    );
  } catch {
    return;
  }
}

export async function readKeycloakProxyRequestBody(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return null;
  try {
    const text = await request.clone().text();
    return parseKeycloakRequestBody(text, request.headers.get("content-type"));
  } catch {
    return null;
  }
}

/** @deprecated Use logApiRequest — kept for imports elsewhere. */
export function writeDebugPayload(value: unknown) {
  void value;
}

/** @deprecated Use logApiRequest */
export function writeDebugResponse(value: unknown) {
  void value;
}