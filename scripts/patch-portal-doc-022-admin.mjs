/**
 * Patches EGMS-DOC-022 on the documentation portal with egms-admin dashboard content.
 * Usage: PORTAL_TOKEN=... node scripts/patch-portal-doc-022-admin.mjs
 */
import fs from "node:fs";
import path from "node:path";

const DOC_ID = "frontend-and-mobile/22-frontend-application-specification.docx";
const PORTAL = process.env.PORTAL_URL || "http://102.203.227.98:8765";
const TOKEN = process.env.PORTAL_TOKEN;
const AUTHOR = process.env.PORTAL_AUTHOR || "EGMS Admin team";
const SUMMARY =
  process.env.PORTAL_SUMMARY ||
  "Document Super Admin portal (egms-admin) home dashboard: stack, API calls, layout, and auth flow.";

if (!TOKEN) {
  console.error("Set PORTAL_TOKEN (from the portal page meta tag portal-token).");
  process.exit(1);
}

const adminBlock = `
<p data-b="200"><br></p>
<h2 data-b="201">2.13 Super Admin Portal (egms-admin) — identity, scope, and references</h2>
<table data-b="202"><tbody><tr data-r="0"><td data-c="0.0"><p>This portal serves platform operators seeded as <strong>super_admin</strong> (<code>admin:system</code>). It implements national configuration, registry oversight, stamp operations, compliance administration, and the platform admin home dashboard. Implementation reference: <strong>egms-admin</strong> repository (<code>README.md</code>, <code>app/</code>, <code>lib/</code>, <code>npm run check:api</code>).</p></td></tr></tbody></table>
<table data-b="203"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Item</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Value</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>Portal name</p></td><td data-c="1.1"><p>EGMS Admin (Super Admin console)</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>Keycloak client ID</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p><code>egms-admin</code> (not <code>egms-web</code>, which is API audience only)</p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>Primary seeded role</p></td><td data-c="3.1"><p><code>super_admin</code></p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>Source repository</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p>egms-admin (Next.js administration console)</p></td></tr>
<tr data-r="5"><td data-c="5.0"><p>Application stack</p></td><td data-c="5.1"><p>Next.js 16 App Router, React 19, TypeScript 5, Tailwind CSS 4, Recharts 3</p></td></tr>
<tr data-r="6"><td data-c="6.0" style="background-color:#F4F7FB"><p>Local development origin</p></td><td data-c="6.1" style="background-color:#F4F7FB"><p><code>http://localhost:5001</code> (<code>npm run dev</code>)</p></td></tr>
<tr data-r="7"><td data-c="7.0"><p>Production origin</p></td><td data-c="7.1"><p>Environment-specific (see <strong>EGMS-DOC-026</strong>; deploy via <code>scripts/deploy-remote.sh</code> in egms-admin)</p></td></tr>
<tr data-r="8"><td data-c="8.0" style="background-color:#F4F7FB"><p>API access</p></td><td data-c="8.1" style="background-color:#F4F7FB"><p>Same-origin <code>/api/v1</code> rewrite; server fetch uses <code>EGMS_API_SERVER_URL</code></p></td></tr>
</tbody></table>
<p data-b="204" style="font-size:10pt"><strong>Dashboard rule.</strong> The admin home calls <code>GET /dashboard/admin</code> only. It must not call <code>GET /dashboard/tax</code> or <code>GET /dashboard/organization</code>. Persona selection is in <code>lib/auth/permissions.ts</code> (<code>dashboardPersona</code>). Wrong-role dashboard calls return <strong>403</strong> at the gateway.</p>
<table data-b="205"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Domain area (egms-admin)</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Portal area</strong></p></th><th data-c="0.2" style="background-color:#1F4E79"><p><strong>Implementation status</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>09-dashboards</p></td><td data-c="1.1"><p>Home dashboard</p></td><td data-c="1.2"><p>Done (<code>GET /dashboard/admin</code> + optional analytics trends)</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>10-super-admin</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p>Users, roles, reference, config, audit</p></td><td data-c="2.2" style="background-color:#F4F7FB"><p>Done (<code>app/(app)/users</code>, <code>lib/api/admin.ts</code>)</p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>05-stamps-and-uid</p></td><td data-c="3.1"><p>Orders, inventory, UID policies, generate</p></td><td data-c="3.2"><p>Done</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>12-search / 13-notifications</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p>Header search, notification bell</p></td><td data-c="4.2" style="background-color:#F4F7FB"><p>Done when permitted</p></td></tr>
</tbody></table>
<p data-b="206" style="font-size:10pt"><strong>References:</strong> egms-admin <code>README.md</code>, <code>data/nav.json</code>, <code>lib/api/*</code>, <code>app/(app)/*</code>; live paths via <code>npm run check:api</code>.</p>
<h2 data-b="207">2.14 Admin dashboard home (<code>/</code>) — data flow and layout</h2>
<table data-b="208"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Step</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Behavior</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>Route</p></td><td data-c="1.1"><p><code>app/(app)/page.tsx</code> → <code>OverviewDashboard</code> in <code>components/overview/OverviewPanels.tsx</code></p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>Session</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p><code>requireSession()</code> loads profile; <code>dashboardPersona</code> must be <code>admin</code></p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>Primary API</p></td><td data-c="3.1"><p><code>GET /api/v1/dashboard/admin</code> via <code>getAdminDashboard</code></p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>Health</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p><code>GET /health</code> merged into system status card</p></td></tr>
<tr data-r="5"><td data-c="5.0"><p>Trends (optional)</p></td><td data-c="5.1"><p>When <code>report:read</code>: six <code>GET /analytics/trends/{metricCode}</code> calls (30-day window) for verification, compliance, and org metrics</p></td></tr>
<tr data-r="6"><td data-c="6.0" style="background-color:#F4F7FB"><p>Normalize</p></td><td data-c="6.1" style="background-color:#F4F7FB"><p><code>lib/admin-dashboard.ts</code> strips tax-queue keys; <code>lib/dashboard.ts</code> builds metrics and chart series; labels via <code>lib/dashboard-labels.ts</code></p></td></tr>
<tr data-r="7"><td data-c="7.0"><p>Render</p></td><td data-c="7.1"><p><code>DashboardLomeAdmin</code> — metric strip, Recharts row, registry table, activity timeline, right rail (sessions, audit link, quick actions, health)</p></td></tr>
<tr data-r="8"><td data-c="8.0" style="background-color:#F4F7FB"><p>Failure</p></td><td data-c="8.1" style="background-color:#F4F7FB"><p>Primary fetch error → <code>PageFailure</code>; empty payload → <code>overview.empty</code>; gateway down on <code>/auth/me</code> → full-page <code>GatewayUnreachableScreen</code></p></td></tr>
</tbody></table>
<p data-b="209" style="font-size:10pt"><strong>Layout regions.</strong> Main column: national count tiles, status pie/area charts, recent UID policies (or failed UID batches), audit outcome timeline. Aside: active session count, 24h audit total (link to <code>/audit</code>), quick links to organizations, facilities, stamp orders, inventory, audit, users. Charts use design tokens from <code>app/globals.css</code> (no raw hex in components).</p>
<h2 data-b="210">2.15 Admin portal — session storage and auth (contrast with Tax portal)</h2>
<table data-b="211"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Token / state</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Storage</strong></p></th><th data-c="0.2" style="background-color:#1F4E79"><p><strong>Notes</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>Access token</p></td><td data-c="1.1"><p>httpOnly cookie <code>egms_at</code></p></td><td data-c="1.2"><p>Server Components read token; not mirrored to <code>localStorage</code> for API calls</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>Refresh token</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p>httpOnly <code>egms_rt</code> (local/hybrid only)</p></td><td data-c="2.2" style="background-color:#F4F7FB"><p>OIDC mode: renew via Keycloak <code>/silent-renew</code>; 401 → <code>/login</code></p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>Organization scope</p></td><td data-c="3.1"><p>httpOnly <code>egms_org</code></p></td><td data-c="3.2"><p>Header selector; default <strong>All</strong> for national admin lists</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>Locale</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p>Cookie <code>egms_locale</code> (<code>en</code> / <code>am</code>)</p></td><td data-c="4.2" style="background-color:#F4F7FB"><p>Chrome via <code>lib/i18n</code>; entity names bilingual in data widgets</p></td></tr>
</tbody></table>
<p data-b="212"><br></p>
`;

async function main() {
  const cachePath = path.join(process.cwd(), ".debug", "22-frontend-application-specification.json");
  let doc;
  if (fs.existsSync(cachePath)) {
    doc = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  }
  const res = await fetch(`${PORTAL}/api/doc?id=${encodeURIComponent(DOC_ID)}`, {
    headers: { "X-Portal-Token": TOKEN },
  });
  if (!res.ok) throw new Error(`GET doc failed: ${res.status} ${await res.text()}`);
  doc = await res.json();

  if (doc.html.includes("2.13 Super Admin Portal")) {
    console.log("Document already contains §2.13 — skipping HTML patch.");
    return;
  }

  let html = doc.html;

  html = html.replace(
    /<p data-b="33"[^>]*>[\s\S]*?<\/p>/,
    `<p data-b="33" style="font-size:10pt">Subsections <strong>2.0</strong> through <strong>2.12</strong> document the implemented <strong>Tax Authority Portal</strong> (Ministry of Revenue, MoR) web client. Subsections <strong>2.13</strong> through <strong>2.15</strong> document the <strong>Super Admin Portal (egms-admin)</strong>, including the platform admin home dashboard. Other EGMS portals (Organization, mobile) use separate repositories and Keycloak clients.</p>`,
  );

  const marker = '<h1 data-b="78">3. API behavior the UI must respect</h1>';
  if (!html.includes(marker)) throw new Error("Could not find section 3 marker — doc structure changed.");
  html = html.replace(marker, adminBlock + marker);

  const revRow = `<tr data-r="4"><td data-c="4.0"><p>1.3</p></td><td data-c="4.1"><p>2 November 2026</p></td><td data-c="4.2"><p>Added §2.13–§2.15 Super Admin Portal (egms-admin) admin dashboard specification.</p></td><td data-c="4.3"><p>${AUTHOR}</p></td></tr></tbody></table>`;
  html = html.replace(
    /<tr data-r="3"><td data-c="3.0" style="background-color:#F4F7FB"><p>1.2<\/p><\/td><td data-c="3.1" style="background-color:#F4F7FB"><p>2 November 2026<\/p><\/td><td data-c="3.2" style="background-color:#F4F7FB"><p>Document Tax Authority Portal \(MoR\) frontend specification in section 2\.<\/p><\/td><td data-c="3.3" style="background-color:#F4F7FB"><p>MoR frontend team<\/p><\/td><\/tr><\/tbody><\/table>/,
    `<tr data-r="3"><td data-c="3.0" style="background-color:#F4F7FB"><p>1.2</p></td><td data-c="3.1" style="background-color:#F4F7FB"><p>2 November 2026</p></td><td data-c="3.2" style="background-color:#F4F7FB"><p>Document Tax Authority Portal (MoR) frontend specification in section 2.</p></td><td data-c="3.3" style="background-color:#F4F7FB"><p>MoR frontend team</p></td></tr>${revRow}`,
  );
  if (!html.includes("1.3</p></td><td data-c=\"4.1\"><p>2 November 2026")) {
    console.warn("Revision history row was not inserted — check table markup.");
  }

  const relatedMarker = "<li data-b=\"92\">documents/frontend/README.md</li></ul>";
  html = html.replace(
    relatedMarker,
    `<li data-b="92">documents/frontend/README.md</li><li data-b="93">egms-admin: <code>components/overview/</code>, <code>app/(app)/</code>, <code>lib/dashboard.ts</code></li></ul>`,
  );

  const payload = {
    id: DOC_ID,
    html,
    baseHash: doc.sha,
    meta: doc.meta,
    summary: SUMMARY,
    author: AUTHOR,
    addRevision: true,
  };

  const preview = await fetch(`${PORTAL}/api/doc/preview`, {
    method: "POST",
    headers: {
      "X-Portal-Token": TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const previewBody = await preview.json();
  if (!preview.ok || !previewBody.ok) {
    console.error("Preview failed:", previewBody);
    process.exit(1);
  }
  console.log("Preview verification passed.");

  const save = await fetch(`${PORTAL}/api/doc/save`, {
    method: "POST",
    headers: {
      "X-Portal-Token": TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const saveBody = await save.json();
  if (!save.ok) {
    console.error("Save failed:", save.status, saveBody);
    process.exit(1);
  }
  console.log("Saved to Word.", saveBody);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
