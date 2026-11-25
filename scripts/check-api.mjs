import fs from "node:fs";
import path from "node:path";
import {
  fetchOpenApiSpec,
  mergeCatalog,
  scanAdminApiClient,
  writeApiDoc,
  endpointsFromOpenApi,
} from "./lib/api-doc-generate.mjs";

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

const base = (
  process.env.EGMS_API_SERVER_URL ||
  process.env.EGMS_API_BASE_URL ||
  (process.env.EGMS_API_PROXY_TARGET
    ? `${process.env.EGMS_API_PROXY_TARGET.replace(/\/$/, "")}/api/v1`
    : "")
).replace(/\/$/, "");

const authority =
  process.env.NEXT_PUBLIC_OIDC_AUTHORITY ||
  process.env.NEXT_PUBLIC_OIDC_ISSUER ||
  "(not set)";

console.log(`OIDC: ${authority}`);
console.log(`API:  ${base || "(not set)"}`);
const swaggerUser = process.env.EGMS_SWAGGER_BASIC_USER?.trim();
console.log(
  swaggerUser
    ? `OpenAPI auth: Basic (${swaggerUser})`
    : "OpenAPI auth: none (set EGMS_SWAGGER_BASIC_USER / EGMS_SWAGGER_BASIC_PASSWORD if /docs-json is protected)",
);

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

function finalizeDoc(meta, endpoints) {
  const out = writeApiDoc(meta, endpoints);
  console.log(`Wrote ${path.relative(process.cwd(), out)} (${endpoints.length} endpoints)`);
}

async function main() {
  const adminEndpoints = scanAdminApiClient();

  if (!base) {
    console.error("Set EGMS_API_SERVER_URL in .env.local");
    finalizeDoc(
      { base: "(not set)", gatewayReachable: false, openApi: null },
      adminEndpoints.map((e) => ({ ...e, adminUsed: true })),
    );
    process.exit(1);
  }

  let healthStatus;
  let authMeStatus;
  let gatewayReachable = false;
  let openApi = null;

  const health = await timedFetch("health", `${base}/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (health) {
    gatewayReachable = health.ok;
    healthStatus = health.status;
  }

  openApi = await fetchOpenApiSpec(base, TIMEOUT_MS);
  if (openApi) console.log(`OpenAPI: ${openApi.url}`);

  let exitCode = 0;

  if (!health) {
    console.error(
      "Cannot reach the EGMS gateway at the configured URL. Check EGMS_API_SERVER_URL, VPN/firewall, and that Nest listens on port 3000.",
    );
    exitCode = 1;
  } else if (!health.ok) {
    console.error("Health check returned a non-OK status. The API process may be unhealthy.");
    exitCode = 1;
  } else {
    const me = await timedFetch("auth/me", `${base}/auth/me`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!me) {
      console.error(
        "Health responded but GET /auth/me did not (timeout or reset). That route is required for OIDC login — check the Nest gateway and any reverse proxy in front of /auth/me.",
      );
      exitCode = 1;
    } else {
      authMeStatus = me.status;
      if (me.status === 404) {
        console.error("GET /auth/me returned 404. EGMS auth routes are not mounted at this base URL.");
        exitCode = 1;
      } else if (me.status === 401 || me.ok) {
        console.log("EGMS API OK (auth/me reachable; 401 without a token is expected).");
      } else {
        console.error(`Unexpected auth/me status ${me.status}.`);
        exitCode = 1;
      }
    }
  }

  const openApiEndpoints = openApi ? endpointsFromOpenApi(openApi.spec) : [];
  const catalog = mergeCatalog(openApiEndpoints, adminEndpoints);

  if (!catalog.some((e) => e.path === "/health" && e.method === "GET")) {
    catalog.unshift({
      method: "GET",
      path: "/health",
      summary: "Gateway liveness (used by check:api)",
      adminUsed: false,
    });
  }
  if (!catalog.some((e) => e.path === "/auth/me" && e.method === "GET")) {
    catalog.push({
      method: "GET",
      path: "/auth/me",
      summary: "Session profile after OIDC (required for admin login)",
      adminUsed: true,
    });
  }

  finalizeDoc(
    {
      base,
      gatewayReachable,
      openApi,
      healthStatus,
      authMeStatus,
    },
    catalog,
  );

  process.exit(exitCode);
}

main();
