import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const SKIP = new Set(["node_modules", ".next", "dist"]);
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const PALETTE = /\b(text|bg|border|ring|from|to|via)-(zinc|slate|neutral|gray)-/;
const errors = [];

/** Wave 9 — forbid Crown `btn btn-*` anywhere in app/components. */
const CROWN_BTN = /\bclassName=(?:\{|")[^"'`}]*\bbtn\s+btn-/;
/** Wave 7 — surfaces use Card/Surface, not Crown `card ui-surface-pad`. */
const LEGACY_CARD_PAD = /\bcard\s+ui-surface-pad\b/;
/** Wave 8 — prefer FormGrid over Tailwind `grid gap-4` on forms. */
const LEGACY_FORM_GRID = /\bgrid gap-4/;
const FORM_GRID_WAVE8_DEFER = new Set([]);

const FORM_GRID_GOLD_PATH_PREFIXES = [
  "app/(app)/account/",
  "app/(app)/organizations/",
  "app/(app)/facilities/",
  "app/login/",
  "components/auth/",
  "components/forms/ChangePasswordForm.tsx",
  "features/organizations/forms/CreateOrganizationForm.tsx",
  "features/organizations/forms/EditOrganizationForm.tsx",
  "features/organizations/forms/OrgEditButton.tsx",
  "features/facilities/forms/CreateFacilityForm.tsx",
  "features/facilities/forms/EditFacilityForm.tsx",
];

function isGoldFormGridPath(rel) {
  return FORM_GRID_GOLD_PATH_PREFIXES.some(
    (prefix) => rel === prefix || rel.startsWith(prefix),
  );
}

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
  // Token definition sources may declare raw hex; component/app CSS must use vars.
  if (
    rel === "app/globals.css" ||
    rel === "app/agency-bridge.css" ||
    rel === "components/ds-next/tokens.css"
  ) {
    return;
  }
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
  if (rel.endsWith(".tsx") && CROWN_BTN.test(text)) {
    errors.push(
      `${rel}: Crown btn classes — use Button / ButtonLink from @/components/ui/Button`,
    );
  }
  if (
    rel.endsWith(".tsx") &&
    rel !== "components/ui/Card.tsx" &&
    LEGACY_CARD_PAD.test(text)
  ) {
    errors.push(
      `${rel}: legacy card ui-surface-pad — use Card / Surface from @/components/ui/Card`,
    );
  }
  if (
    rel.endsWith(".tsx") &&
    rel.startsWith("components/forms/") &&
    !FORM_GRID_WAVE8_DEFER.has(rel) &&
    LEGACY_FORM_GRID.test(text)
  ) {
    errors.push(
      `${rel}: legacy form grid — use FormGrid from @/components/ui/FormGrid`,
    );
  }
  if (
    rel.endsWith(".tsx") &&
    isGoldFormGridPath(rel) &&
    LEGACY_FORM_GRID.test(text)
  ) {
    errors.push(
      `${rel}: legacy form grid on gold path — use FormGrid from @/components/ui/FormGrid`,
    );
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
