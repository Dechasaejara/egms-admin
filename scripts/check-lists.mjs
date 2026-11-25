/**
 * Enforces list + DAL protocols (DEV.md N3; EGMS.md P1–P2, §6).
 * Run via: npm run check:lists · merge gate: npm run verify
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const SKIP = new Set(["node_modules", ".next", "dist"]);
const errors = [];

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, visit);
    else if (/\.(tsx|ts)$/.test(entry.name)) visit(full);
  }
}

function rel(file) {
  return path.relative(ROOT, file).replaceAll("\\", "/");
}

function isClientModule(text) {
  const head = text.slice(0, 400);
  return /^\s*["']use client["'];?/m.test(head);
}

function hasRuntimeLibApiImport(text) {
  const lines = text.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("import ")) continue;
    if (!trimmed.includes('from "@/lib/api') && !trimmed.includes("from '@/lib/api")) {
      continue;
    }
    if (
      trimmed.includes('from "@/lib/api/types"') ||
      trimmed.includes("from '@/lib/api/types'")
    ) {
      continue;
    }
    if (trimmed.startsWith("import type ")) continue;
    return true;
  }
  return false;
}

function checkPages(file, text) {
  const r = rel(file);
  if (!r.match(/^app\/\(app\)\/.+\/page\.tsx$/)) return;

  if (text.includes("ServerListToolbar") && !text.includes("SERVER_LIST_GRID_FEATURES")) {
    errors.push(`${r}: ServerListToolbar requires SERVER_LIST_GRID_FEATURES (DEV §4)`);
  }
  if (text.includes("SERVER_LIST_GRID_FEATURES")) {
    if (!text.includes("ServerListToolbar") && !text.includes("PageFailure")) {
      errors.push(`${r}: SERVER_LIST_GRID_FEATURES list should use ServerListToolbar + PageFailure`);
    }
    if (/features=\{[\s\S]*LIST_GRID_FEATURES/.test(text) && !text.includes("SERVER_LIST_GRID_FEATURES")) {
      errors.push(`${r}: use SERVER_LIST_GRID_FEATURES on gateway-backed lists (not LIST_GRID_FEATURES)`);
    }
  }
  if (text.includes("DataGrid") && text.includes("serverPagination")) {
    if (!text.includes("SERVER_LIST_GRID_FEATURES") && !text.includes("ServerListToolbar")) {
      errors.push(`${r}: server-paged list missing list protocol (§4) — migrate or exempt in check-lists`);
    }
  }
  if (/\.catch\s*\(\s*\(\)\s*=>\s*\[\]/.test(text)) {
    errors.push(`${r}: .catch(() => []) on primary data is forbidden (N10, E1)`);
  }
}

walk(path.join(ROOT, "app"), (file) => {
  const text = fs.readFileSync(file, "utf8");
  checkPages(file, text);
  if (isClientModule(text) && hasRuntimeLibApiImport(text)) {
    errors.push(`${rel(file)}: client module must not import runtime @/lib/api (N3)`);
  }
});

walk(path.join(ROOT, "components"), (file) => {
  const text = fs.readFileSync(file, "utf8");
  if (isClientModule(text) && hasRuntimeLibApiImport(text)) {
    errors.push(`${rel(file)}: client module must not import runtime @/lib/api (N3)`);
  }
});

/** Routes not yet on §4 pattern — shrink this list as you ship (DEV §12). */
const LIST_PROTOCOL_DEFER = new Set([
  "app/(app)/catalog/page.tsx",
  "app/(app)/licenses/page.tsx",
  "app/(app)/users/page.tsx",
  "app/(app)/roles/page.tsx",
  "app/(app)/audit/page.tsx",
  "app/(app)/integrations/page.tsx",
  "app/(app)/operations/page.tsx",
  "app/(app)/devices/page.tsx",
  "app/(app)/uid-policies/page.tsx",
  "app/(app)/system-config/page.tsx",
  "app/(app)/broadcasts/page.tsx",
  "app/(app)/reference/categories/page.tsx",
]);

const filtered = errors.filter((e) => {
  const route = e.split(":")[0];
  if (!LIST_PROTOCOL_DEFER.has(route)) return true;
  return !e.includes("list protocol") && !e.includes("SERVER_LIST_GRID");
});

if (filtered.length) {
  console.error("List protocol check failed:\n" + filtered.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}
console.log("List protocol check passed.");