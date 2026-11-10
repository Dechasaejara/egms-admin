/**
 * Fills empty / contributor admin sections on the documentation portal from egms-admin.
 * Usage: PORTAL_TOKEN=... node scripts/patch-portal-admin-fill-all.mjs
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
    console.error("Preview failed for", doc.id, previewBody.checks?.filter((c) => !c.ok));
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
  console.log("Saved", doc.docNumber || doc.id, saveBody.revisionVersion || saveBody.savedAt);
  return true;
}

const ORANGE =
  /<table data-b="\d+"><tbody><tr data-r="0"><td data-c="0\.0" style="background-color:#FFF4E5[^"]*"><p><span style="color:#1F4E79"><strong>Contributor input required:[\s\S]*?<\/table>/;

function fillAfterHeading(html, headingText, replacementTable, tag = "h2") {
  const h = html.indexOf(`>${headingText}</${tag}>`);
  if (h < 0) return null;
  const slice = html.slice(h);
  const m = slice.match(ORANGE);
  if (!m) return null;
  const start = h + slice.indexOf(m[0]);
  return html.slice(0, start) + replacementTable + html.slice(start + m[0].length);
}

const fillAfterH2 = (html, text, table) => fillAfterHeading(html, text, table, "h2");

function table2col(rows, dataB = "900") {
  const body = rows
    .map(
      (r, i) =>
        `<tr data-r="${i + 1}"><td data-c="${i + 1}.0"${i % 2 ? ' style="background-color:#F4F7FB"' : ""}><p>${r[0]}</p></td><td data-c="${i + 1}.1"${i % 2 ? ' style="background-color:#F4F7FB"' : ""}><p>${r[1]}</p></td></tr>`,
    )
    .join("");
  return `<table data-b="${dataB}"><thead><tr data-r="0"><th data-c="0.0" style="background-color:#1F4E79"><p><strong>Topic</strong></p></th><th data-c="0.1" style="background-color:#1F4E79"><p><strong>egms-admin implementation</strong></p></th></tr></thead><tbody>${body}</tbody></table>`;
}

function patch024(html) {
  if (!html.includes("UI/UX team — provide the approved information architecture")) return null;
  let out = html;
  const sections = [
    [
      "1.1 Information architecture",
      table2col([
        ["Shell", "Top header (org scope, locale, user, search, notifications) + collapsible sidebar + edge-aligned workspace (<code>AppShell</code>)."],
        ["Primary persona", "<code>super_admin</code> / platform admin; tax and org personas share the same app with different home APIs."],
        ["Content areas", "Overview home, registry, stamps/logistics, compliance, reference data, access (IAM), system config, reports."],
        ["Source", "<code>data/nav.json</code>, <code>components/layout/AppShell.tsx</code>, <code>lib/auth/permissions.ts</code>."],
      ], "901"),
    ],
    [
      "1.2 Navigation model",
      table2col([
        ["Definition", "Tree in <code>data/nav.json</code>; filtered by <code>filterNav</code> in <code>lib/nav.ts</code>."],
        ["Gates", "<code>adminOnly</code>, <code>scheduleOnly</code>, <code>broadcastOnly</code>, <code>notifyOpsOnly</code> plus permission helpers."],
        ["Mobile", "Sidebar drawer on small viewports — navigation is not desktop-only."],
        ["Active state", "<code>currentNavHref</code> longest-prefix match on pathname."],
      ], "902"),
    ],
    [
      "1.3 Screen specifications",
      table2col([
        ["List pages", "<code>PageHeader</code> → <code>PageListShell</code> → <code>DataGrid</code> (see catalog/facilities references)."],
        ["Detail pages", "<code>DetailLayout</code> + <code>DetailPanel</code> / <code>DetailFieldGrid</code>; workflow in <code>LifecycleAside</code>."],
        ["Admin home", "<code>DashboardLomeAdmin</code> — metric strip, charts, registry table, activity rail (<code>components/overview/</code>, <code>lib/dashboard.ts</code>)."],
        ["Auth", "<code>/login</code>, <code>/callback</code>, <code>/silent-renew</code>."],
      ], "903"),
    ],
    [
      "1.4 Interaction states",
      table2col([
        ["Loading", "Route <code>loading.tsx</code> / <code>Suspense</code> skeletons (<code>DashboardSkeleton</code>, <code>RouteSkeleton</code>)."],
        ["Primary error", "<code>PageFailure</code> — failed main <code>query</code>."],
        ["Secondary error", "<code>SectionFailure</code> for partial widgets."],
        ["Forbidden", "<code>ForbiddenState</code> when permission missing."],
        ["Mutations", "<code>MutationForm</code> pending + gateway error text; writes disabled when <code>useWritesFrozen</code>."],
        ["Empty", "Dedicated empty copy via <code>t()</code>; not silent <code>.catch(() =&gt; [])</code> on primary data."],
      ], "904"),
    ],
    [
      "1.5 Visual standards and design tokens",
      table2col([
        ["Source file", "<code>app/globals.css</code> — CSS variables mapped in <code>@theme</code>."],
        ["Brand", "<code>--primary</code>, <code>--accent</code>, <code>--secondary</code>; 60/30/10 neutral/secondary/primary rule."],
        ["Surfaces", "<code>--background-canvas</code>, <code>--surface-*</code>, <code>--border</code> / <code>border-hairline</code>."],
        ["Semantic", "<code>--success</code>, <code>--warning</code>, <code>--error</code>, soft variants."],
        ["Components", "Shared classes <code>.btn</code>, <code>.field</code>, <code>.card</code> — no raw hex in TSX."],
      ], "905"),
    ],
    [
      "1.6 Typography",
      table2col([
        ["Page title", "<code>.page-header-title</code> / <code>PageHeader</code> (one H1 per route)."],
        ["Section", "<code>.ui-section-title</code> inside <code>.list-section</code>."],
        ["Panel", "<code>.detail-panel-title</code>."],
        ["Labels", "<code>.label</code> / <code>Field</code> — always visible."],
        ["IDs", "<code>.detail-value-pill</code> / monospace for codes."],
      ], "906"),
    ],
    [
      "1.7 Responsive breakpoints",
      table2col([
        ["Minimum width", "Phone layout (≤48rem / --bp-phone-max): usable without horizontal page scroll."],
        ["Tables", "<code>.table-scroll</code> horizontal scroller."],
        ["Touch", "<code>--touch</code> (~44px) for <code>.btn</code> and <code>.field</code> on small screens."],
        ["Header", "Org selector and locale wrap; sidebar becomes drawer."],
      ], "907"),
    ],
    [
      "1.8 Accessibility standard and exceptions",
      table2col([
        ["Labels", "Visible labels on fields; placeholders supplement only."],
        ["Icon buttons", "<code>aria-label</code> on icon-only controls."],
        ["Focus", "Brand focus ring token — outlines not removed."],
        ["Skip link", "Portal chrome patterns; admin follows shared button/input semantics."],
        ["Exceptions", "No formal WCAG audit record in repo; run <code>npm run check:ui</code> before merge."],
      ], "908"),
    ],
    [
      "1.9 Localization and Amharic layout",
      table2col([
        ["Chrome", "<code>t(locale, key)</code> in <code>lib/i18n/en.ts</code> and <code>am.ts</code>."],
        ["Locale cookie", "<code>egms_locale</code>; <code>&lt;html lang&gt;</code> matches."],
        ["Data", "<code>BilingualField</code> / <code>BilingualName</code> for EN+AM entity fields."],
        ["Geography", "Reference options show both languages."],
      ], "909"),
    ],
    [
      "1.10 Content style",
      table2col([
        ["Tone", "Operational admin copy — short labels, no marketing fluff (<code>app/globals.css</code>, <code>lib/i18n</code>)."],
        ["Errors", "Show gateway <code>error.message</code>; log <code>correlationId</code> for support."],
        ["Confirmations", "Destructive actions require confirm + <code>reason</code> when API allows."],
        ["Status", "<code>StatusBadge</code> for lifecycle states from API enums."],
      ], "910"),
    ],
  ];
  for (const [title, table] of sections) {
    const next = fillAfterH2(out, title, table);
    if (!next) {
      console.warn("024: could not fill", title);
      continue;
    }
    out = next;
  }
  if (out.includes("Contributor input required: </strong></span>UI/UX team")) {
    console.warn("024: some contributor boxes remain");
  }
  return out;
}

function patch025a(html) {
  if (html.includes("Facility and production line approval")) return null;
  let out = html;
  out =
    fillAfterH2(
      out,
      "1.6 Production approval matrix",
      table2col([
        ["Facility lifecycle", "Tax/platform users with <code>facility:approve</code> (or platform admin) approve/suspend via facility detail <code>LifecycleAside</code> and <code>/facilities</code> grid."],
        ["Production lines", "Registered on facility detail; line board at <code>/operations</code>; printer attach on line (<code>POST /production-lines/:id/printers</code>)."],
        ["Stamp operations", "National stamp ops at <code>/production</code>; UID generate on policies/batches when permitted."],
        ["Physical profiles", "Global printer profile approval at <code>/devices</code> → <code>POST /admin/physical-profiles/:id/approve</code>."],
        ["UI gate", "<code>canApproveFacility</code>, <code>canApproveStamps</code>, <code>hasAdminSystem</code> in <code>lib/auth/permissions.ts</code>."],
      ], "320"),
    ) ?? out;
  out =
    fillAfterH2(
      out,
      "1.7 Break-glass local login procedure",
      `<table data-b="321"><tbody><tr data-r="0"><td data-c="0.0"><p><strong>Production default:</strong> <code>NEXT_PUBLIC_AUTH_MODE=oidc</code> with Keycloak client <code>egms-admin</code>. Users authenticate at the IdP; the console stores tokens in httpOnly cookies (<code>egms_at</code>, <code>egms_rt</code> when hybrid).</p><p><strong>Local/hybrid:</strong> When <code>NEXT_PUBLIC_LOCAL_AUTH_ENABLED=true</code>, <code>POST /auth/login</code> may be used; forced change at <code>/login/change-password</code> when <code>mustChangePassword</code> and provider is not OIDC.</p><p><strong>Break-glass:</strong> Enable local mode only on a controlled workstation; disable after incident. Document gateway user linkage (username/email must match seeded EGMS user). See egms-admin <code>lib/auth/</code>, <code>app/login</code>, <code>app/callback</code>.</p></td></tr></tbody></table>`,
    ) ?? out;
  out =
    fillAfterH2(
      out,
      "1.8 Support contact and service hours",
      `<table data-b="322"><tbody><tr data-r="0"><td data-c="0.0"><p><strong>First line:</strong> MoR EGMS programme operations (internal) — route production admin incidents through the same channel as API/Keycloak outages.</p><p><strong>Self-check:</strong> Verify <code>GET /api/v1/health</code>, Keycloak reachability, and <code>EGMS_API_SERVER_URL</code> from the admin host (<code>GatewayUnreachableScreen</code> indicates profile load failure).</p><p><strong>Deploy reference:</strong> egms-admin <code>scripts/deploy-remote.sh</code>, <code>scripts/nginx-egms-admin.conf.example</code> (host <code>102.213.70.114</code>, nginx port 80 → Next.js, pm2 process <code>egms-admin</code>).</p><p><strong>Service hours:</strong> Contributor input required — operations owner to publish official hours and escalation numbers.</p></td></tr></tbody></table>`,
    ) ?? out;
  return out;
}

const ADMIN_022_BLOCK = `
<h2 data-b="400">2.16 Super Admin Portal — application framework and deployment</h2>
${table2col(
  [
    ["Framework", "Next.js 16.3 App Router, React 19, TypeScript 5, Tailwind CSS 4, Recharts 3."],
    ["Repository", "egms-admin (this administration console)."],
    ["Dev origin", "<code>http://localhost:5001</code> (<code>npm run dev</code> via <code>scripts/dev.mjs</code>)."],
    ["Production", "pm2 <code>egms-admin</code>; nginx TLS/proxy per <code>scripts/deploy-env.production.example</code> and nginx sample."],
    ["Build", "<code>npm ci</code>, <code>npm run build</code>; restart after any <code>NEXT_PUBLIC_*</code> change."],
  ],
  "401",
)}
<h2 data-b="402">2.17 Super Admin Portal — route inventory (summary)</h2>
${table2col(
  [
    ["Auth", "/login, /callback, /silent-renew, /login/change-password"],
    ["Home", "/ — persona dashboard (<code>GET /dashboard/admin</code> for super_admin)"],
    ["Registry", "/organizations, /facilities, /catalog, /licenses, /onboarding"],
    ["Stamps", "/stamps/*, /inventory, /uid-policies, /production, /payments, /devices, /shipments"],
    ["Platform", "/users, /roles, /audit, /system-config, /feature-flags, /reference/*, /reports"],
  ],
  "403",
)}
<p data-b="404" style="font-size:10pt">Full list: egms-admin <code>data/nav.json</code>.</p>
<h2 data-b="405">2.18 Super Admin Portal — navigation</h2>
${table2col(
  [
    ["Config", "<code>data/nav.json</code> + <code>lib/nav.ts</code>"],
    ["Filter", "<code>hasAdminSystem</code>, schedule/broadcast/notification ops flags in <code>NavMenu.tsx</code>"],
    ["Role", "Built for <code>super_admin</code>; other personas see reduced trees"],
  ],
  "406",
)}
<h2 data-b="407">2.19 Super Admin Portal — session storage</h2>
${table2col(
  [
    ["Access", "httpOnly <code>egms_at</code> — server reads via <code>lib/session.ts</code> / <code>lib/dal.ts</code>"],
    ["Refresh", "<code>egms_rt</code> + <code>egms_ap</code> for local/hybrid only"],
    ["Scope", "<code>egms_org</code> organization header cookie"],
  ],
  "408",
)}
<h2 data-b="409">2.20 Super Admin Portal — HTTP errors</h2>
${table2col(
  [
    ["400/409/429/503", "<code>ApiError</code> → <code>PageFailure</code> or mutation inline error"],
    ["401", "OIDC: redirect <code>/login</code> (no EGMS refresh in oidc mode)"],
    ["403", "<code>ForbiddenState</code> or permission message"],
    ["Gateway", "<code>GatewayUnreachableScreen</code> when <code>/auth/me</code> cannot reach API"],
  ],
  "410",
)}
<h2 data-b="411">2.21 Super Admin Portal — platform mode</h2>
${table2col(
  [
    ["Status", "<code>readSystemStatus()</code> in app layout; <code>PlatformModeProvider</code>"],
    ["Banner", "<code>PlatformBanner</code> for NOTICE/CIP/changeover"],
    ["Writes", "<code>useWritesFrozen</code> disables mutating controls when <code>restrictsWrites</code>"],
  ],
  "412",
)}
<h2 data-b="413">2.22 Super Admin Portal — pagination and empty states</h2>
${table2col(
  [
    ["Reads", "<code>query</code> / <code>queryRecord</code> in <code>lib/query.ts</code>"],
    ["Grids", "Server pagination via API <code>page</code>/<code>limit</code> where supported"],
    ["Empty/error", "<code>PageFailure</code>, empty sections via i18n — no fake empty lists on error"],
  ],
  "414",
)}
<h2 data-b="415">2.23 Super Admin Portal — storage uploads</h2>
<table data-b="416"><tbody><tr data-r="0"><td data-c="0.0"><p>License/KYC evidence uses <code>lib/api/storage.ts</code> on organization and license detail flows. Client enforces documented size limits before upload; errors use the same <code>ApiError</code> pattern. Cap designer and stamp assets use public/static paths where applicable.</p></td></tr></tbody></table>
<h2 data-b="417">2.24 Super Admin Portal — notification SSE</h2>
${table2col(
  [
    ["Bell", "<code>NotificationBell.tsx</code> when <code>notification:read</code>"],
    ["Ticket", "Server action → <code>POST /notifications/stream-ticket</code>"],
    ["Stream", "<code>EventSource</code> on <code>/api/v1/notifications/stream?ticket=…</code> with reconnect backoff"],
  ],
  "418",
)}
<h2 data-b="419">2.25 Super Admin Portal — responsive behavior</h2>
${table2col(
  [
    ["Bar", "Phone breakpoint (--bp-phone-max); drawer nav; <code>.table-scroll</code>"],
    ["Dashboard", "<code>dashboard-lome*</code> CSS stacks metric strip and rail"],
  ],
  "420",
)}
<h2 data-b="421">2.26 Super Admin Portal — localization</h2>
${table2col(
  [
    ["Library", "<code>lib/i18n</code> (not next-intl)"],
    ["Locales", "<code>en</code>, <code>am</code> via <code>egms_locale</code>"],
  ],
  "422",
)}
<h2 data-b="423">2.27 Super Admin Portal — test approach</h2>
<table data-b="424"><tbody><tr data-r="0"><td data-c="0.0"><p><code>npm run check:ui</code>, <code>npm run lint</code>, <code>npm run build</code> before merge. Manual OIDC login against Keycloak <code>egms-admin</code> client and smoke test of <code>/</code> admin dashboard. Automated E2E not checked in for this console.</p></td></tr></tbody></table>
<p data-b="425"><br></p>
`;

function patch022(html) {
  if (html.includes("2.16 Super Admin Portal — application framework")) return null;
  const marker = '<h2 data-b="92">2.13 Organization Portal — identity, scope, and references</h2>';
  if (!html.includes(marker)) throw new Error("022: org marker missing");
  return html.replace(marker, ADMIN_022_BLOCK + marker);
}

function patch026(html) {
  if (html.includes("egms-admin deployment (verified baseline)")) return null;
  const orange =
    /<table data-b="\d+"><tbody><tr data-r="0"><td data-c="0\.0" style="background-color:#FFF4E5[^"]*"><p><span style="color:#1F4E79"><strong>Contributor input required:[\s\S]*?DevOps team — confirm the production host[\s\S]*?<\/table>/;
  const repl = `<h2 data-b="200">3.1 egms-admin deployment (verified baseline)</h2>
${table2col(
  [
    ["Host example", "102.213.70.114 — nginx on port 80 proxies to Next.js (see QUICK-DEPLOY)"],
    ["Process", "pm2 process name <code>egms-admin</code>"],
    ["API/IdP", "LAN to 102.203.227.98:3000 (API) and :8082 (Keycloak); env in <code>.env.local</code>"],
    ["Keycloak", "Client <code>egms-admin</code> — redirect URIs for admin origin + <code>/callback</code>, <code>/silent-renew</code>"],
    ["Rollback", "Redeploy previous build artifact via <code>scripts/deploy-remote.sh</code>; no DB migration in admin app"],
  ],
  "201",
)}
<p data-b="202" style="font-size:10pt"><strong>3. Not established (platform-wide)</strong> — production host/TLS for all EGMS components remains operator-owned. Admin console specifics above are documented from egms-admin deploy scripts.</p>`;
  if (!orange.test(html)) return null;
  return html.replace(orange, repl);
}

function patch016(html) {
  if (html.includes("9. Super Admin web client")) return null;
  let out = html;
  const contrib6 = fillAfterHeading(
    out,
    "6. Contribution",
    `<table data-b="600"><tbody><tr data-r="0"><td data-c="0.0"><p>Backend: pull requests to main/develop with tests/migrations as in README. <strong>egms-admin</strong>: follow <code>README.md</code> and <code>.cursor/rules/egms-admin-ui.mdc</code>; run <code>npm run check:ui</code> and <code>npm run build</code> on UI changes. Branch naming and reviewer quorum remain programme policy.</p></td></tr></tbody></table>`,
    "h1",
  );
  if (contrib6) out = contrib6;
  const relMarker = out.match(/<h1 data-b="\d+">8\. Related documents<\/h1>/);
  if (!relMarker) return null;
  const h1 = relMarker.index;
  const block = `<h1 data-b="650">9. Super Admin web client (egms-admin)</h1>
${table2col(
  [
    ["Clone", "egms-admin repository (separate from API monorepo)."],
    ["Install", "<code>npm install</code>, copy <code>.env.example</code> → <code>.env.local</code>."],
    ["Run", "<code>npm run dev</code> — default <code>http://localhost:5001</code>."],
    ["API", "Set <code>EGMS_API_SERVER_URL</code> and <code>EGMS_API_PROXY_TARGET</code> to running gateway."],
    ["Auth", "Keycloak client <code>egms-admin</code>; see <code>.env.example</code>, <code>lib/auth/oidc-config.ts</code>, and <code>README.md</code>."],
    ["Verify", "<code>npm run check:ui</code>, <code>npm run build</code>."],
  ],
  "651",
)}
<p data-b="652"><br></p>`;
  return out.slice(0, h1) + block + out.slice(h1);
}

async function main() {
  const jobs = [
    {
      id: "frontend-and-mobile/24-ui-ux-accessibility.docx",
      patch: patch024,
      summary: "Fill §1.1–§1.10 UI/UX from egms-admin design system.",
    },
    {
      id: "frontend-and-mobile/25a-administrator-guide.docx",
      patch: patch025a,
      summary: "Fill §1.6–§1.8 admin operator sections from console implementation.",
    },
    {
      id: "frontend-and-mobile/22-frontend-application-specification.docx",
      patch: patch022,
      summary: "Add §2.16–§2.27 Super Admin Portal frontend specification.",
    },
    {
      id: "deployment-and-operations/26-deployment-guide.docx",
      patch: patch026,
      summary: "Document egms-admin deployment baseline in §3.1.",
    },
    {
      id: "development/16-developer-setup-and-contribution.docx",
      patch: patch016,
      summary: "Add §9 egms-admin developer setup.",
    },
  ];

  for (const job of jobs) {
    const doc = await getDoc(job.id);
    const next = job.patch(doc.html);
    if (!next) {
      console.log("Skip:", job.id);
      continue;
    }
    await saveDoc(doc, next, job.summary);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
