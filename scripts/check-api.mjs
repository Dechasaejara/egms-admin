import fs from "node:fs";
import path from "node:path";

function loadEnv(name) {
  const file = path.join(process.cwd(), name);
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

function exit(code) {
  setTimeout(() => process.exit(code), 100);
}

loadEnv(".env");
loadEnv(".env.local");

const base = (
  process.env.EGMS_API_SERVER_URL ||
  process.env.EGMS_API_BASE_URL ||
  (process.env.EGMS_API_PROXY_TARGET
    ? `${process.env.EGMS_API_PROXY_TARGET.replace(/\/$/, "")}/api/v1`
    : "")
).replace(/\/$/, "");

if (!base) {
  console.error("Set EGMS_API_SERVER_URL in .env.local");
  exit(1);
}

const authority =
  process.env.NEXT_PUBLIC_OIDC_AUTHORITY ||
  process.env.NEXT_PUBLIC_OIDC_ISSUER ||
  "(not set)";

console.log(`OIDC: ${authority}`);
console.log(`API:  ${base}`);

const TIMEOUT_MS = 12_000;

async function timedFetch(label, url, init) {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    console.log(`${label} → HTTP ${response.status}`);
    return response;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`${label} → failed (${message})`);
    return null;
  }
}

const health = await timedFetch("health", `${base}/health`, {
  method: "GET",
  headers: { Accept: "application/json" },
});
if (!health) {
  console.error(
    "Cannot reach the EGMS gateway at the configured URL. Check EGMS_API_SERVER_URL, VPN/firewall, and that Nest listens on port 3000.",
  );
  process.exit(1);
}
if (!health.ok) {
  console.error("Health check returned a non-OK status. The API process may be unhealthy.");
  process.exit(1);
}

const me = await timedFetch("auth/me", `${base}/auth/me`, {
  method: "GET",
  headers: { Accept: "application/json" },
});
if (!me) {
  console.error(
    "Health responded but GET /auth/me did not (timeout or reset). That route is required for OIDC login — check the Nest gateway and any reverse proxy in front of /auth/me.",
  );
  process.exit(1);
}
if (me.status === 404) {
  console.error("GET /auth/me returned 404. EGMS auth routes are not mounted at this base URL.");
  process.exit(1);
}
if (me.status === 401 || me.ok) {
  console.log("EGMS API OK (auth/me reachable; 401 without a token is expected).");
  process.exit(0);
}
console.error(`Unexpected auth/me status ${me.status}.`);
process.exit(1);
