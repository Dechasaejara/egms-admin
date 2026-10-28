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

loadEnv(".env");
loadEnv(".env.local");

const issuer = (
  process.env.NEXT_PUBLIC_OIDC_AUTHORITY ||
  process.env.NEXT_PUBLIC_OIDC_ISSUER ||
  "http://localhost:8080/realms/egms"
).replace(/\/$/, "");

const url = `${issuer}/.well-known/openid-configuration`;

try {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    console.error(`HTTP ${response.status} ${url}`);
    process.exit(1);
  }
  const body = await response.json();
  const clientId =
    process.env.NEXT_PUBLIC_OIDC_CLIENT_ID?.trim() || "egms-admin";
  const origin = (process.env.NEXT_PUBLIC_APP_ORIGIN || "http://localhost:3001").replace(
    /\/$/,
    "",
  );
  const callback =
    process.env.NEXT_PUBLIC_OIDC_REDIRECT_URL?.trim() || `${origin}/callback`;
  const silent =
    process.env.NEXT_PUBLIC_OIDC_SILENT_RENEW_URL?.trim() || `${origin}/silent-renew`;
  console.log("Keycloak OK");
  console.log(`issuer: ${body.issuer}`);
  console.log(`admin client_id: ${clientId}`);
  console.log(`Valid redirect URIs: ${callback}, ${silent}`);
  console.log(`Web origin: ${origin}`);
} catch (error) {
  console.error("Keycloak not reachable:", error instanceof Error ? error.message : error);
  process.exit(1);
}
