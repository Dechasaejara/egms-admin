/**
 * Enforces list + DAL protocols (server-first lists; contract-honest pagination).
 * Server-paged DataGrids must not use client search/filter chrome (rules A–E).
 * Run via: npm run check:lists · merge gate: npm run verify
 */
import fs from "node:fs";
import path from "node:path";
import { checkListSource } from "./lib/check-lists-rules.mjs";

const ROOT = path.resolve(process.cwd());
const SKIP = new Set(["node_modules", ".next", "dist"]);
const SCAN_DIRS = ["app", "components", "features"];

/**
 * Primary list routes exempt from the §4 page protocol. Empty on purpose:
 * every `app/(app)/**\/page.tsx` list must pass. Do not add routes here —
 * migrate the list to SERVER_LIST_GRID_FEATURES + ServerListToolbar instead.
 */
const LIST_PROTOCOL_DEFER = new Set([]);

function walk(dir, visit) {
  if (!fs.existsSync(dir)) return;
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

const errors = [];

for (const dir of SCAN_DIRS) {
  walk(path.join(ROOT, dir), (file) => {
    const text = fs.readFileSync(file, "utf8");
    errors.push(...checkListSource(rel(file), text));
  });
}

const filtered = errors.filter((e) => {
  const route = e.split(":")[0];
  return !LIST_PROTOCOL_DEFER.has(route);
});

if (filtered.length) {
  console.error("List protocol check failed:\n" + filtered.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}
console.log("List protocol check passed.");
