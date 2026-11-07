/**
 * Patches EGMS-DOC-025A, DOC-009, and DOC-018 with egms-admin implementation facts.
 * Usage: PORTAL_TOKEN=... node scripts/patch-portal-docs-admin-continue.mjs
 */
const PORTAL = process.env.PORTAL_URL || "http://102.203.227.98:8765";
const TOKEN = process.env.PORTAL_TOKEN;
const AUTHOR = process.env.PORTAL_AUTHOR || "EGMS Admin team";

if (!TOKEN) {
  console.error("Set PORTAL_TOKEN.");
  process.exit(1);
}

async function getDoc(id) {
  const res = await fetch(`${PORTAL}/api/doc?id=${encodeURIComponent(id)}`, {
    headers: { "X-Portal-Token": TOKEN },
  });
  if (!res.ok) throw new Error(`GET ${id}: ${res.status}`);
  return res.json();
}

async function saveDoc(doc, html, summary) {
  const payload = {
    id: doc.id,
    html,
    baseHash: doc.sha,
    meta: doc.meta,
    summary,
    author: AUTHOR,
    addRevision: true,
  };
  const preview = await fetch(`${PORTAL}/api/doc/preview`, {
    method: "POST",
    headers: { "X-Portal-Token": TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const previewBody = await preview.json();
  if (!preview.ok || !previewBody.ok) {
    console.error("Preview failed:", previewBody);
    return false;
  }
  const save = await fetch(`${PORTAL}/api/doc/save`, {
    method: "POST",
    headers: { "X-Portal-Token": TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const saveBody = await save.json();
  if (!save.ok) {
    console.error("Save failed:", saveBody);
    return false;
  }
  console.log("Saved", doc.id, saveBody.revisionVersion || saveBody.savedAt);
  return true;
}

function patch025a(html) {
  if (html.includes("1.9 Platform admin home")) return null;
  const block = `
<h2 data-b="300">1.9 Platform admin home (egms-admin)</h2>
<table data-b="301"><tbody><tr data-r="0"><td data-c="0.0"><p>Sign in with Keycloak client <code>egms-admin</code> and role <code>super_admin</code> (<code>admin:system</code>). Open <strong>Overview</strong> (<code>/</code>). The console loads <code>GET /api/v1/dashboard/admin</code> only — not the tax or organization dashboard APIs.</p></td></tr></tbody></table>
<table data-b="302"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Widget</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Operator use</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>Metric strip</p></td><td data-c="1.1"><p>National counts (users, organizations, stamp inventory, UID batches). Follow links into registry or inventory.</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>Charts</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p>Status breakdowns from the dashboard payload; optional 30-day trends when <code>report:read</code> is granted.</p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>Recent UID policies / failed batches</p></td><td data-c="3.1"><p>Open policy detail or investigate failed generation rows.</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>Active sessions / audit (24h)</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p>Session health; audit total links to <code>/audit</code> for drill-down.</p></td></tr>
<tr data-r="5"><td data-c="5.0"><p>Quick actions</p></td><td data-c="5.1"><p>Shortcuts to organizations, facilities, stamp orders, inventory, audit, users.</p></td></tr>
<tr data-r="6"><td data-c="6.0" style="background-color:#F4F7FB"><p>System status</p></td><td data-c="6.1" style="background-color:#F4F7FB"><p>Gateway health from <code>GET /health</code> plus platform mode signals (see §1.4).</p></td></tr>
</tbody></table>
<p data-b="303" style="font-size:10pt">If the dashboard request fails, the UI shows an error — not an empty shell. If the gateway is unreachable during profile load, a full-page gateway notice appears. Specification: <strong>EGMS-DOC-022</strong> §2.13–§2.15; egms-admin <strong>docs/13-admin-dashboard-ui.md</strong>.</p>
<h2 data-b="304">1.10 Console areas (sidebar)</h2>
<table data-b="305"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Menu group</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>Typical super_admin tasks</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0"><p>Registry</p></td><td data-c="1.1"><p>Organizations, facilities, catalog, licenses</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB"><p>Stamps &amp; logistics</p></td><td data-c="2.1" style="background-color:#F4F7FB"><p>Orders, inventory, UID policies and batches, payments, shipments, factory devices</p></td></tr>
<tr data-r="3"><td data-c="3.0"><p>Compliance</p></td><td data-c="3.1"><p>Alerts, cases, verification analytics, compliance rules (admin)</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB"><p>Reference</p></td><td data-c="4.1" style="background-color:#F4F7FB"><p>Geography, languages, categories, ports, excise tariffs</p></td></tr>
<tr data-r="5"><td data-c="5.0"><p>Access</p></td><td data-c="5.1"><p>Users, roles, audit log</p></td></tr>
<tr data-r="6"><td data-c="6.0" style="background-color:#F4F7FB"><p>System</p></td><td data-c="6.1" style="background-color:#F4F7FB"><p>Configuration revisions, feature flags, providers, workflows, templates, job schedules</p></td></tr>
</tbody></table>
<p data-b="306" style="font-size:10pt">Navigation is permission-filtered. Items marked admin-only in the app require <code>admin:system</code>. Full route list: egms-admin <strong>docs/14-admin-portal-routes-and-nav.md</strong>.</p>
<p data-b="307"><br></p>
`;
  const marker = '<h1 data-b="50">2. Related documents</h1>';
  const at = html.indexOf(marker);
  if (at < 0) throw new Error("025A: missing Related documents heading");
  return html.slice(0, at) + block + html.slice(at);
}

function patch009(html) {
  if (html.includes("egms-admin (Super Admin")) return null;
  const insert = `<h2 data-b="200">1.1 Web client — Super Admin portal (egms-admin)</h2>
<table data-b="201"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Path / repository</strong></p></th><th data-c="0.1" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Responsibility</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0" style="font-size:9pt"><p>egms-admin repository · <code>app/(app)/</code></p></td><td data-c="1.1" style="font-size:9pt"><p>Next.js 16 administration console: registry, stamps, compliance admin, IAM, platform config.</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB;font-size:9pt"><p><code>lib/api/*</code>, <code>lib/actions/*</code></p></td><td data-c="2.1" style="background-color:#F4F7FB;font-size:9pt"><p>Gateway HTTP clients and server mutations (tokens in httpOnly cookies).</p></td></tr>
<tr data-r="3"><td data-c="3.0" style="font-size:9pt"><p><code>data/nav.json</code>, <code>lib/nav.ts</code></p></td><td data-c="3.1" style="font-size:9pt"><p>Sidebar structure and permission-filtered navigation.</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB;font-size:9pt"><p><code>components/overview/*</code></p></td><td data-c="4.1" style="background-color:#F4F7FB;font-size:9pt"><p>Persona-specific home dashboards (<code>GET /dashboard/admin</code> for <code>super_admin</code>).</p></td></tr>
</tbody></table>
<p data-b="202"><br></p>`;
  if (html.includes("1.1 Web client — Super Admin portal")) return null;
  const markers = [
    "<h1 data-b=\"32\">2. Feature modules</h1>",
    "<h1 data-b=\"33\">2. Feature modules</h1>",
  ];
  const marker = markers.find((m) => html.includes(m));
  if (!marker) throw new Error("009: section 2 marker missing");
  return html.replace(marker, insert + marker);
}

function patch018(html) {
  if (html.includes("3.1 egms-admin web client")) return null;
  const block = `
<h2 data-b="200">3.1 egms-admin web client variables</h2>
<p data-b="201" style="font-size:10pt">These variables apply to the <strong>Super Admin</strong> Next.js app (repository <strong>egms-admin</strong>). They are not validated by the API Joi schema. Source: <code>.env.example</code> in that repository; detail in egms-admin <strong>docs/15-admin-portal-environment.md</strong>.</p>
<table data-b="202"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Name</strong></p></th><th data-c="0.1" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Required</strong></p></th><th data-c="0.2" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Default / example</strong></p></th><th data-c="0.3" style="background-color:#1F4E79;font-size:9pt;color:#FFFFFF"><p><strong>Purpose</strong></p></th></tr></thead><tbody>
<tr data-r="1"><td data-c="1.0" style="font-size:9pt"><p>PORT</p></td><td data-c="1.1" style="font-size:9pt"><p>No</p></td><td data-c="1.2" style="font-size:9pt"><p>5001</p></td><td data-c="1.3" style="font-size:9pt"><p>Next.js listen port</p></td></tr>
<tr data-r="2"><td data-c="2.0" style="background-color:#F4F7FB;font-size:9pt"><p>NEXT_PUBLIC_APP_ORIGIN</p></td><td data-c="2.1" style="background-color:#F4F7FB;font-size:9pt"><p>Yes (prod)</p></td><td data-c="2.2" style="background-color:#F4F7FB;font-size:9pt"><p><code>http://localhost:5001</code></p></td><td data-c="2.3" style="background-color:#F4F7FB;font-size:9pt"><p>Canonical admin origin</p></td></tr>
<tr data-r="3"><td data-c="3.0" style="font-size:9pt"><p>NEXT_PUBLIC_API_BASE_URL</p></td><td data-c="3.1" style="font-size:9pt"><p>Yes</p></td><td data-c="3.2" style="font-size:9pt"><p><code>/api/v1</code></p></td><td data-c="3.3" style="font-size:9pt"><p>Browser API prefix</p></td></tr>
<tr data-r="4"><td data-c="4.0" style="background-color:#F4F7FB;font-size:9pt"><p>EGMS_API_SERVER_URL</p></td><td data-c="4.1" style="background-color:#F4F7FB;font-size:9pt"><p>Yes</p></td><td data-c="4.2" style="background-color:#F4F7FB;font-size:9pt"><p><code>http://host:3000/api/v1</code></p></td><td data-c="4.3" style="background-color:#F4F7FB;font-size:9pt"><p>Server-side gateway URL</p></td></tr>
<tr data-r="5"><td data-c="5.0" style="font-size:9pt"><p>EGMS_API_PROXY_TARGET</p></td><td data-c="5.1" style="font-size:9pt"><p>Dev / proxy</p></td><td data-c="5.2" style="font-size:9pt"><p>Gateway origin</p></td><td data-c="5.3" style="font-size:9pt"><p>Rewrite target for <code>/api/v1</code></p></td></tr>
<tr data-r="6"><td data-c="6.0" style="background-color:#F4F7FB;font-size:9pt"><p>NEXT_PUBLIC_OIDC_CLIENT_ID</p></td><td data-c="6.1" style="background-color:#F4F7FB;font-size:9pt"><p>Yes</p></td><td data-c="6.2" style="background-color:#F4F7FB;font-size:9pt"><p><code>egms-admin</code></p></td><td data-c="6.3" style="background-color:#F4F7FB;font-size:9pt"><p>Keycloak public client</p></td></tr>
<tr data-r="7"><td data-c="7.0" style="font-size:9pt"><p>NEXT_PUBLIC_OIDC_AUTHORITY</p></td><td data-c="7.1" style="font-size:9pt"><p>Yes</p></td><td data-c="7.2" style="font-size:9pt"><p>Realm issuer URL</p></td><td data-c="7.3" style="font-size:9pt"><p>OIDC issuer</p></td></tr>
<tr data-r="8"><td data-c="8.0" style="background-color:#F4F7FB;font-size:9pt"><p>NEXT_PUBLIC_AUTH_MODE</p></td><td data-c="8.1" style="background-color:#F4F7FB;font-size:9pt"><p>No</p></td><td data-c="8.2" style="background-color:#F4F7FB;font-size:9pt"><p><code>oidc</code></p></td><td data-c="8.3" style="background-color:#F4F7FB;font-size:9pt"><p>Production uses OIDC only</p></td></tr>
</tbody></table>
<p data-b="203"><br></p>`;
  const marker = "<h1 data-b=\"41\">4. Database configuration rows</h1>";
  if (!html.includes(marker)) throw new Error("018: section 4 marker missing");
  return html.replace(marker, block + marker);
}

async function main() {
  const docs = [
    {
      id: "frontend-and-mobile/25a-administrator-guide.docx",
      patch: patch025a,
      summary: "Add §1.9–§1.10 egms-admin home and sidebar operator guide.",
    },
    {
      id: "architecture/09-component-and-module-reference.docx",
      patch: patch009,
      summary: "Add §1.1 egms-admin web client module reference.",
    },
    {
      id: "development/18-environment-and-configuration.docx",
      patch: patch018,
      summary: "Add §3.1 egms-admin environment variables.",
    },
  ];

  for (const { id, patch, summary } of docs) {
    const doc = await getDoc(id);
    const next = patch(doc.html);
    if (!next) {
      console.log("Skip (already patched):", id);
      continue;
    }
    await saveDoc(doc, next, summary);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
