const SENSITIVE_KEY_RE =
  /^(access_?token|refresh_?token|id_?token|code|mfa_?token|password|client_?secret)$/i;

export type KeycloakDebugRecord = {
  at: string;
  method: string;
  path: string;
  upstreamUrl: string;
  status: number;
  ok: boolean;
  request: {
    query: string | null;
    body: unknown;
  };
  response: unknown;
  statusText?: string;
  errorMessage?: string;
  rewritten?: boolean;
};

function isDev() {
  return process.env.NODE_ENV === "development";
}

export function keycloakDebugLoggingEnabled() {
  if (!isDev()) return false;
  const flag = process.env.EGMS_API_DEBUG_LOG?.trim();
  if (flag === "0" || flag === "false") return false;
  return true;
}

export function redactKeycloakUrl(url: string) {
  try {
    const parsed = new URL(url);
    for (const key of ["code", "refresh_token", "access_token", "id_token", "session_state"]) {
      if (parsed.searchParams.has(key)) {
        const value = parsed.searchParams.get(key) ?? "";
        parsed.searchParams.set(
          key,
          value ? `${value.slice(0, 6)}…[redacted:${value.length}]` : "[redacted]",
        );
      }
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export function parseKeycloakResponseLog(text: string, contentType: string) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (contentType.includes("application/json")) {
    try {
      return redactDeep(JSON.parse(trimmed) as unknown, 0);
    } catch {
      return trimmed.length > 4000 ? `${trimmed.slice(0, 4000)}…[truncated]` : trimmed;
    }
  }
  if (trimmed.length > 4000) {
    return `${trimmed.slice(0, 4000)}…[truncated:${trimmed.length}]`;
  }
  return trimmed;
}

export function parseKeycloakRequestBody(bodyText: string, contentType: string | null) {
  if (!bodyText) return null;
  if (contentType?.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(bodyText);
    const out: Record<string, string> = {};
    for (const [key, value] of params.entries()) {
      if (SENSITIVE_KEY_RE.test(key)) {
        out[key] = "[redacted]";
      } else if (value.length > 80) {
        out[key] = `${value.slice(0, 8)}…[redacted:${value.length}]`;
      } else {
        out[key] = value;
      }
    }
    return out;
  }
  if (contentType?.includes("application/json")) {
    try {
      return redactDeep(JSON.parse(bodyText) as unknown, 0);
    } catch {
      return bodyText.length > 2000 ? `${bodyText.slice(0, 2000)}…[truncated]` : bodyText;
    }
  }
  return bodyText.length > 500 ? `${bodyText.slice(0, 500)}…[truncated]` : bodyText;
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

/** Console-only Keycloak log (safe for Edge middleware / server refresh). */
export function logKeycloakToConsole(record: KeycloakDebugRecord) {
  if (!keycloakDebugLoggingEnabled()) return;
  const safe = {
    ...record,
    upstreamUrl: redactKeycloakUrl(record.upstreamUrl),
    request: { ...record.request, body: redactDeep(record.request.body, 0) },
    response: redactDeep(record.response, 0),
  };
  const headline = `${safe.method} ${safe.path} → ${safe.status}${safe.ok ? "" : " !"}`;
  console.log(`[egms keycloak] ${headline}`);
  console.log(JSON.stringify(safe, null, 2));
}