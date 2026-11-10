/**
 * Sync egms-admin SSOT → hosted documentation portal.
 * Usage: npm run doc:submit
 * Requires PORTAL_TOKEN in .env.local (see scripts/README-doc-portal.md).
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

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

function runNode(script) {
  console.log(`\n→ node ${script}`);
  const r = spawnSync(process.execPath, [script], {
    stdio: "inherit",
    env: process.env,
    cwd: process.cwd(),
  });
  if (r.status !== 0) {
    console.error(`Failed: ${script} (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
}

function stampPortalDoc(iso) {
  const portalMd = path.join(process.cwd(), "scripts", "README-doc-portal.md");
  if (!fs.existsSync(portalMd)) return;
  let md = fs.readFileSync(portalMd, "utf8");
  const row = `| Last portal submit | ${iso} |`;
  if (md.includes("| Last portal submit |")) {
    md = md.replace(/\| Last portal submit \|[^|\n]*\|/g, row);
  } else {
    md = md.trimEnd() + `\n\n${row}\n`;
  }
  fs.writeFileSync(portalMd, md, "utf8");
  console.log(`Updated scripts/README-doc-portal.md (${iso})`);
}

loadEnv(".env");
loadEnv(".env.local");

if (!process.env.PORTAL_TOKEN?.trim()) {
  console.error("Set PORTAL_TOKEN in .env.local — see scripts/README-doc-portal.md.");
  process.exit(1);
}

if (!process.env.PORTAL_URL) {
  process.env.PORTAL_URL = "http://102.203.227.98:8765";
}

const skipApi =
  process.env.DOC_SUBMIT_SKIP_API === "1" ||
  process.env.DOC_SUBMIT_SKIP_API === "true" ||
  process.argv.includes("--skip-api");

if (!skipApi) {
  console.log("→ npm run check:api (refresh docs/API.md)");
  const check = spawnSync("npm", ["run", "check:api"], {
    stdio: "inherit",
    env: process.env,
    cwd: process.cwd(),
    shell: true,
  });
  if (check.status !== 0) {
    console.warn(
      "check:api failed (gateway may be down). API.md was still refreshed if possible. Continuing portal submit…",
    );
  }
} else {
  console.log("Skipping check:api (DOC_SUBMIT_SKIP_API or --skip-api).");
}

const patchScripts = [
  "scripts/patch-portal-admin-fill-all.mjs",
  "scripts/patch-portal-docs-admin-continue.mjs",
];

for (const script of patchScripts) {
  runNode(script);
}

const submittedAt = new Date().toISOString();
stampPortalDoc(submittedAt);
console.log("\nPortal submit complete.");
console.log(`Portal: ${process.env.PORTAL_URL}`);
