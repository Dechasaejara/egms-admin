import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const DEBUG_DIR = join(process.cwd(), ".debug");

const SENSITIVE_KEY_RE =
  /^(access_?token|refresh_?token|id_?token|mfa_?token|device_?key|enrollment_?token|password|secret|client_?secret|authorization)$/i;

function isDev() {
  return process.env.NODE_ENV === "development";
}

function debugLogToConsole() {
  return isDev() && process.env.EGMS_API_DEBUG_LOG === "1";
}

function debugWriteFiles() {
  return isDev() && process.env.EGMS_API_DEBUG_FILE === "1";
}

export function debugLoggingActive() {
  return debugLogToConsole() || debugWriteFiles();
}

export function redactDebugPayload(value: unknown): unknown {
  return redactDeep(value, 0);
}

function redactDeep(value: unknown, depth: number): unknown {
  if (depth > 12) return "[max-depth]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    if (value.length > 12 && /^[A-Za-z0-9._\-]+$/.test(value)) {
      return `${value.slice(0, 6)}…[redacted:${value.length}]`;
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

async function writeJson(name: "payload" | "response", value: unknown) {
  if (!debugLoggingActive()) return;
  const safe = redactDebugPayload(value);
  let json: string;
  try {
    json = `${stringifyJson(safe, 2)}\n`;
  } catch {
    return;
  }
  if (debugLogToConsole()) {
    console.log(`[egms api ${name}]\n${json}`);
  }
  if (!debugWriteFiles()) return;
  try {
    await mkdir(DEBUG_DIR, { recursive: true });
    await writeFile(join(DEBUG_DIR, `${name}.json`), json, "utf8");
  } catch {
    return;
  }
}

export function writeDebugPayload(value: unknown) {
  return writeJson("payload", value);
}

export function writeDebugResponse(value: unknown) {
  return writeJson("response", value);
}
