import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const SKIP = new Set(["node_modules", ".next", "dist"]);
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const PALETTE = /\b(text|bg|border|ring|from|to|via)-(zinc|slate|neutral|gray)-/;
const errors = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) check(full);
  }
}

function check(file) {
  const rel = path.relative(ROOT, file).replaceAll("\\", "/");
  const text = fs.readFileSync(file, "utf8");
  if (rel === "app/globals.css") return;
  if (HEX.test(text) && !rel.startsWith("lib/i18n/")) {
    errors.push(`${rel}: raw hex color — use tokens in app/globals.css`);
  }
  if (PALETTE.test(text)) {
    errors.push(`${rel}: forbidden gray palette (zinc/slate/neutral/gray)`);
  }
  if (
    rel.endsWith(".tsx") &&
    rel.startsWith("app/") &&
    /<PageHeader[\s\S]*title="[A-Za-z]/.test(text)
  ) {
    errors.push(`${rel}: hardcoded PageHeader title — use t(locale, key)`);
  }
  if (
    rel.endsWith(".tsx") &&
    /<WorkflowForm(?![^>]*locale=)/.test(text) &&
    text.includes("<WorkflowForm")
  ) {
    const matches = text.match(/<WorkflowForm\b[^>]*>/g) ?? [];
    if (matches.some((tag) => !tag.includes("locale="))) {
      errors.push(`${rel}: WorkflowForm missing locale`);
    }
  }
  if (
    rel.endsWith(".tsx") &&
    text.includes("<GeoCascade") &&
    !text.includes("locale=")
  ) {
    errors.push(`${rel}: GeoCascade missing locale`);
  }
}

walk(path.join(ROOT, "app"));
walk(path.join(ROOT, "components"));

const en = fs.readFileSync(path.join(ROOT, "lib/i18n/en.ts"), "utf8");
const am = fs.readFileSync(path.join(ROOT, "lib/i18n/am.ts"), "utf8");
const enKeys = [...en.matchAll(/^\s{2,4}([a-zA-Z]+):/gm)].map((m) => m[1]);
const amKeys = [...am.matchAll(/^\s{2,4}([a-zA-Z]+):/gm)].map((m) => m[1]);
if (enKeys.length !== amKeys.length) {
  errors.push(
    `i18n key count mismatch: en=${enKeys.length} am=${amKeys.length} — keep dictionaries in sync`,
  );
}

if (errors.length) {
  console.error("UI checklist failed:\n" + errors.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}
console.log("UI checklist passed.");
