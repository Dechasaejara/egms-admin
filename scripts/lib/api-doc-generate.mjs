import fs from "node:fs";
import path from "node:path";

const SCAN_SKIP = new Set([
  "client.ts",
  "config.ts",
  "types.ts",
  "error-envelope.ts",
  "rate-limit.ts",
  "debug.ts",
]);

/** @typedef {{ method: string, path: string, summary: string, module?: string, adminUsed?: boolean }} Endpoint */

const CATEGORY_RULES = [
  {
    id: "health",
    title: "Health & system status",
    intro: "Liveness and platform mode signals used by the admin shell.",
    test: (p) => /^\/health\b|^\/system\/status/.test(p),
  },
  {
    id: "auth",
    title: "Authentication & session",
    intro: "OIDC-backed session; profile and org context after login.",
    test: (p) => /^\/auth\b/.test(p),
  },
  {
    id: "dashboard",
    title: "Dashboards",
    intro: "Persona home metrics. This app uses `/dashboard/admin` only.",
    test: (p) => /^\/dashboard\b/.test(p),
  },
  {
    id: "search",
    title: "Search",
    intro: "Global search from the header when permitted.",
    test: (p) => /^\/search\b/.test(p),
  },
  {
    id: "users",
    title: "Users & access",
    intro: "National user directory, roles, sessions, and field officers.",
    test: (p) => /^\/users\b|^\/field-officers\b|^\/officer-devices\b|^\/admin\/roles\b|^\/admin\/permissions\b/.test(p),
  },
  {
    id: "organizations",
    title: "Organizations & onboarding",
    intro: "Registry lifecycle, members, and org-scoped nested resources.",
    test: (p) => /^\/organizations\b|^\/onboarding\b/.test(p),
  },
  {
    id: "facilities",
    title: "Facilities & production lines",
    intro: "Sites, lines, runs, and printer attachment.",
    test: (p) => /^\/facilities\b|^\/production-lines\b|^\/production-runs\b/.test(p),
  },
  {
    id: "catalog",
    title: "Catalog & products",
    intro: "Products, variants, packaging, and approvals.",
    test: (p) =>
      /^\/products\b|^\/product-variants\b|^\/packaging\b|^\/organizations\/[^/]+\/products/.test(p),
  },
  {
    id: "licenses",
    title: "Licensing",
    intro: "License applications and issued licenses.",
    test: (p) => /^\/license-applications\b|^\/licenses\b|^\/organizations\/[^/]+\/license/.test(p),
  },
  {
    id: "stamps",
    title: "Stamps, UID & dot code",
    intro: "Orders, inventory, batches, UID jobs, policies, and dot-code issuance.",
    test: (p) =>
      /^\/stamp-|^\/stamps\b|^\/admin\/uid-|^\/uid-policies\b|^\/admin\/dotcode\b|^\/stamp-reconciliations\b|^\/organizations\/[^/]+\/stamp/.test(p),
  },
  {
    id: "payments",
    title: "Payments",
    intro: "Admin payment transitions (mark paid, etc.).",
    test: (p) => /^\/admin\/payments\b|^\/payments\b/.test(p),
  },
  {
    id: "distribution",
    title: "Distribution & trace",
    intro: "Partners, trace entities, shipments, and timelines.",
    test: (p) =>
      /^\/distribution\b|^\/organizations\/[^/]+\/trace\b|^\/organizations\/[^/]+\/distribution/.test(p),
  },
  {
    id: "operations",
    title: "Production operations",
    intro: "Line operations board and related production APIs.",
    test: (p) => /^\/operations\b|^\/production-operations\b/.test(p),
  },
  {
    id: "devices",
    title: "Factory printers & device monitor",
    intro: "Printer registry, profiles, and monitor endpoints.",
    test: (p) =>
      /^\/admin\/devices\b|^\/devices\b|^\/admin\/physical-profiles\b|^\/admin\/devices\/monitor/.test(p),
  },
  {
    id: "edge",
    title: "Edge & integrations",
    intro: "Edge gateways, external systems, and integration requests.",
    test: (p) => /^\/admin\/edge\b|^\/edge\b|^\/admin\/external-systems\b|^\/integration-requests\b/.test(p),
  },
  {
    id: "platform",
    title: "Platform mode & schedules",
    intro: "CIP windows, maintenance windows, and broadcasts.",
    test: (p) => /^\/cip-windows\b|^\/maintenance-windows\b|^\/broadcasts\b/.test(p),
  },
  {
    id: "compliance",
    title: "Compliance & verification",
    intro: "Alerts, cases, inspections, enforcement, rules, and verification admin.",
    test: (p) =>
      /^\/compliance\b|^\/admin\/compliance\b|^\/verification\b|^\/inspection-templates\b|^\/admin\/verification/.test(p),
  },
  {
    id: "notifications",
    title: "Notifications",
    intro: "In-app notifications, preferences, and templates.",
    test: (p) => /^\/notifications\b|^\/admin\/notification-templates\b/.test(p),
  },
  {
    id: "reporting",
    title: "Reporting & analytics",
    intro: "Report jobs and analytics endpoints exposed to admin.",
    test: (p) => /^\/admin\/report|^\/reports\b|^\/analytics\b/.test(p),
  },
  {
    id: "reference",
    title: "Reference data",
    intro: "Admin reference browsers under `/admin/reference/*`.",
    test: (p) => /^\/admin\/reference\b|^\/reference\b/.test(p),
  },
  {
    id: "admin",
    title: "Platform administration",
    intro: "Feature flags, system config, workflows, jobs, audit, storage admin.",
    test: (p) => /^\/admin\b/.test(p),
  },
  {
    id: "storage",
    title: "Storage & uploads",
    intro: "Upload init/complete and download URLs.",
    test: (p) => /^\/storage\b/.test(p),
  },
];

function categoryFor(pathNorm) {
  for (const rule of CATEGORY_RULES) {
    if (rule.test(pathNorm)) return rule;
  }
  return {
    id: "other",
    title: "Other",
    intro: "Endpoints not yet classified; update `scripts/lib/api-doc-generate.mjs` if needed.",
    test: () => true,
  };
}

function normalizePath(raw) {
  return raw
    .replace(/\$\{[^}]+\}/g, "{param}")
    .replace(/\{param\}(\/\{param\})+/g, (m) => m)
    .replace(/\/+/g, "/");
}

function inferMethod(fn, snippet) {
  if (fn === "apiPage" || fn === "apiListAll" || fn === "apiList") return "GET";
  const m = snippet.match(/method:\s*["'](GET|POST|PUT|PATCH|DELETE)["']/i);
  return m ? m[1].toUpperCase() : "GET";
}

function noteBefore(src, index) {
  const before = src.slice(Math.max(0, index - 500), index);
  const jsdoc = before.match(/\/\*\*([\s\S]*?)\*\//);
  if (jsdoc) {
    const line = jsdoc[1]
      .split("\n")
      .map((l) => l.replace(/^\s*\*\s?/, "").trim())
      .find((l) => l && !l.startsWith("@"));
    if (line) return line.replace(/^L1:\s*/, "");
  }
  const fn = before.match(/export\s+async\s+function\s+(\w+)/);
  if (fn) return `Client: \`${fn[1]}\``;
  return "";
}

function explainEndpoint(method, pathNorm) {
  const tail = pathNorm.split("/").filter(Boolean).pop() ?? "";
  const verbs = {
    submit: "Submit for review",
    approve: "Approve",
    reject: "Reject",
    cancel: "Cancel",
    suspend: "Suspend",
    activate: "Activate",
    close: "Close",
    revoke: "Revoke",
    dispatch: "Mark dispatched",
    receive: "Mark received",
    allocate: "Allocate resources",
    generate: "Generate records",
    init: "Start upload",
    complete: "Complete upload",
    monitor: "Monitor status",
    reclassify: "Reclassify device",
    "unlock-login": "Unlock login",
    "keycloak-link": "Link identity account",
    pack: "Pack trace unit",
    unpack: "Unpack trace unit",
    seal: "Seal trace unit",
  };
  if (verbs[tail]) return `${verbs[tail]} (\`${method} ${pathNorm}\`)`;
  if (method === "GET" && pathNorm.includes("{param}") && !pathNorm.endsWith("{param}")) {
    return `Fetch one record (\`${pathNorm}\`)`;
  }
  if (method === "GET") return `List or read (\`${pathNorm}\`)`;
  if (method === "POST") return `Create or action (\`${pathNorm}\`)`;
  if (method === "PUT" || method === "PATCH") return `Update (\`${pathNorm}\`)`;
  if (method === "DELETE") return `Delete (\`${pathNorm}\`)`;
  return `\`${method} ${pathNorm}\``;
}

/** @returns {Endpoint[]} */
export function scanAdminApiClient() {
  const dir = path.join(process.cwd(), "lib", "api");
  const endpoints = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".ts") || SCAN_SKIP.has(name)) continue;
    const filePath = path.join(dir, name);
    const src = fs.readFileSync(filePath, "utf8");
    const module = name.replace(/\.ts$/, "");
    const re =
      /\b(apiRequest|apiPage|apiListAll|apiList)\s*(?:<[^>]*>)?\s*\(\s*(`([^`]+)`|"([^"]+)"|'([^']+)')/g;
    let m;
    while ((m = re.exec(src))) {
      const fn = m[1];
      const rawPath = m[3] || m[4] || m[5];
      if (!rawPath.startsWith("/")) continue;
      const pathNorm = normalizePath(rawPath);
      const snippet = src.slice(m.index, m.index + 500);
      const method = inferMethod(fn, snippet);
      const note = noteBefore(src, m.index);
      const summary = note || explainEndpoint(method, pathNorm);
      endpoints.push({
        method,
        path: pathNorm,
        summary,
        module,
        adminUsed: true,
      });
    }
  }
  return dedupeEndpoints(endpoints);
}

/** @param {Endpoint[]} list */
function dedupeEndpoints(list) {
  const map = new Map();
  for (const e of list) {
    const key = `${e.method} ${e.path}`;
    const prev = map.get(key);
    if (!prev) map.set(key, e);
    else if (e.summary && e.summary.length > (prev.summary?.length ?? 0)) map.set(key, e);
  }
  return [...map.values()].sort((a, b) =>
    a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path),
  );
}

function swaggerBasicAuthHeaders() {
  const user = process.env.EGMS_SWAGGER_BASIC_USER?.trim();
  const password = process.env.EGMS_SWAGGER_BASIC_PASSWORD;
  if (!user || password === undefined || password === "") return {};
  const token = Buffer.from(`${user}:${password}`, "utf8").toString("base64");
  return { Authorization: `Basic ${token}` };
}

/** @returns {Promise<{ spec: object, url: string } | null>} */
export async function fetchOpenApiSpec(base, timeoutMs = 12_000) {
  const root = base.replace(/\/api\/v1$/, "");
  const candidates = [
    `${base}/docs-json`,
    `${base}/openapi.json`,
    `${root}/api-json`,
    `${root}/openapi.json`,
    `${base}/swagger-json`,
    `${root}/swagger-json`,
  ];
  const authHeaders = swaggerBasicAuthHeaders();
  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", ...authHeaders },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) continue;
      const spec = await res.json();
      if (spec && typeof spec === "object" && spec.paths) return { spec, url };
    } catch {
      /* try next */
    }
  }
  return null;
}

/** @param {object} spec */
export function endpointsFromOpenApi(spec) {
  /** @type {Endpoint[]} */
  const out = [];
  for (const [pathKey, item] of Object.entries(spec.paths ?? {})) {
    const pathNorm = pathKey.replace(/\{[^}]+\}/g, "{param}");
    for (const [verb, op] of Object.entries(item)) {
      if (!["get", "post", "put", "patch", "delete", "options", "head"].includes(verb)) continue;
      const method = verb.toUpperCase();
      const summary =
        (typeof op.summary === "string" && op.summary) ||
        (typeof op.description === "string" && op.description.split("\n")[0]) ||
        explainEndpoint(method, pathNorm);
      const tag = Array.isArray(op.tags) && op.tags[0] ? String(op.tags[0]) : null;
      out.push({
        method,
        path: pathNorm,
        summary: tag ? `${summary} (tag: ${tag})` : summary,
        adminUsed: false,
        tag,
      });
    }
  }
  return dedupeEndpoints(out);
}

function openapiTagToCategory(tag) {
  if (!tag) return categoryFor("/");
  const t = tag.toLowerCase();
  if (t.includes("auth")) return CATEGORY_RULES.find((r) => r.id === "auth");
  if (t.includes("stamp")) return CATEGORY_RULES.find((r) => r.id === "stamps");
  if (t.includes("user")) return CATEGORY_RULES.find((r) => r.id === "users");
  if (t.includes("admin")) return CATEGORY_RULES.find((r) => r.id === "admin");
  if (t.includes("health")) return CATEGORY_RULES.find((r) => r.id === "health");
  return {
    id: `tag-${tag}`,
    title: tag,
    intro: `OpenAPI tag \`${tag}\`.`,
    test: () => false,
  };
}

/** @param {Endpoint[]} endpoints @param {boolean} useOpenApiTags */
function groupByCategory(endpoints, useOpenApiTags) {
  /** @type {Map<string, { rule: typeof CATEGORY_RULES[0], items: Endpoint[] }>} */
  const groups = new Map();
  for (const e of endpoints) {
    const rule =
      useOpenApiTags && e.tag ? openapiTagToCategory(e.tag) : categoryFor(e.path);
    const id = rule.id;
    if (!groups.has(id)) groups.set(id, { rule, items: [] });
    groups.get(id).items.push(e);
  }
  for (const g of groups.values()) {
    g.items.sort((a, b) =>
      a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path),
    );
  }
  const ordered = [...groups.values()].sort((a, b) => a.rule.title.localeCompare(b.rule.title));
  return ordered;
}

/**
 * @param {{ base: string, gatewayReachable: boolean, openApi: { spec: object, url: string } | null, healthStatus?: number, authMeStatus?: number }} meta
 */
export function renderApiMarkdown(meta, endpoints) {
  const generatedAt = new Date().toISOString();
  const source = meta.openApi
    ? `OpenAPI (\`${meta.openApi.url}\`)`
    : "egms-admin `lib/api/*` scan (gateway OpenAPI not available)";
  const adminOnly = endpoints.filter((e) => e.adminUsed);
  const lines = [
    "# EGMS Gateway API reference",
    "",
    "> **Auto-generated** — do not edit by hand. Updated by `npm run check:api`.",
    ">",
    "> Product contracts: sibling `egms-docs`. Agent entry: root `AGENTS.md`.",
    "",
    "| Field | Value |",
    "| --- | --- |",
    `| Generated | ${generatedAt} |`,
    `| API base | \`${meta.base}\` |`,
    `| Source | ${source} |`,
    `| Gateway reachable | ${meta.gatewayReachable ? "yes" : "no"} |`,
  ];
  if (meta.healthStatus != null) lines.push(`| \`GET /health\` | HTTP ${meta.healthStatus} |`);
  if (meta.authMeStatus != null)
    lines.push(`| \`GET /auth/me\` | HTTP ${meta.authMeStatus} |`);
  lines.push(
    `| Endpoints in this doc | ${endpoints.length} |`,
    `| Bound in admin client | ${adminOnly.length} |`,
    "",
    "## How to read this file",
    "",
    "- **Category** groups paths by admin domain (stamps, users, platform, …).",
    "- **Admin client** = path used from `lib/api/*` in egms-admin.",
    "- If OpenAPI is missing, only **admin-bound** routes appear — run against a live gateway for the full catalog when the API team exposes OpenAPI.",
    "",
  );

  const useTags = Boolean(meta.openApi);
  const groups = groupByCategory(endpoints, useTags);
  for (const { rule, items } of groups) {
    lines.push(`## ${rule.title}`, "", rule.intro, "", "| Method | Path | Summary | Admin client |", "| --- | --- | --- | --- |");
    for (const e of items) {
      const used = e.adminUsed ? "yes" : "—";
      const sum = e.summary.replace(/\|/g, "\\|");
      lines.push(`| ${e.method} | \`${e.path}\` | ${sum} | ${used} |`);
    }
    lines.push("");
  }

  lines.push("## Changelog", "", "| Date | Note |", "| --- | --- |", `| ${generatedAt.slice(0, 10)} | Regenerated by check:api |`, "");
  return lines.join("\n");
}

/** @param {typeof meta} meta */
export function writeApiDoc(meta, endpoints, outFile = path.join(process.cwd(), "docs", "API.md")) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const md = renderApiMarkdown(meta, endpoints);
  fs.writeFileSync(outFile, md, "utf8");
  return outFile;
}

/**
 * Merge OpenAPI endpoints with admin scan — mark adminUsed when path/method matches
 * @param {Endpoint[]} openApi
 * @param {Endpoint[]} admin
 */
export function mergeCatalog(openApi, admin) {
  if (!openApi.length) return admin.map((e) => ({ ...e, adminUsed: true }));
  const adminKeys = new Set(admin.map((e) => `${e.method} ${e.path}`));
  const merged = openApi.map((e) => ({
    ...e,
    adminUsed: adminKeys.has(`${e.method} ${e.path}`),
  }));
  for (const e of admin) {
    const key = `${e.method} ${e.path}`;
    if (!merged.some((m) => `${m.method} ${m.path}` === key)) {
      merged.push({ ...e, adminUsed: true });
    }
  }
  return dedupeEndpoints(merged);
}
