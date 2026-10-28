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

try {
  const health = await fetch(`${base}/health`, { signal: AbortSignal.timeout(8000) });
  console.log(`health → HTTP ${health.status}`);
  if (!health.ok) exit(1);

  const me = await fetch(`${base}/auth/me`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  console.log(`auth/me → HTTP ${me.status}`);
  if (me.status === 404) exit(1);
  if (me.status === 401 || me.ok) {
    console.log("EGMS API OK");
    exit(0);
  }
  exit(1);
} catch (e) {
  console.error("Not reachable:", e instanceof Error ? e.message : e);
  console.error("Start EGMS on port 3000 and allow inbound TCP from this machine.");
  exit(1);
}
