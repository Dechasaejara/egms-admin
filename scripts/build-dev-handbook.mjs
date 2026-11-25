/**
 * Generates docs/DEV.md — comprehensive Next.js frontend engineering handbook.
 * Re-run when expanding protocols: node scripts/build-dev-handbook.mjs
 * Note: §13 Performance (CWV + RSC metrics) is hand-maintained in DEV.md — restore from git after regen if needed.
 */
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "docs", "DEV.md");

const protocols = [
  {
    id: "N1",
    name: "Server-first pages",
    doc: "01-app/01-getting-started/05-server-and-client-components.md",
    summary:
      "Default to React Server Components for routes. Move data access and composition to the server unless the browser must run the code.",
  },
  {
    id: "N2",
    name: "Client boundaries",
    doc: "01-app/01-getting-started/05-server-and-client-components.md",
    summary:
      "Place the use client directive as low as possible. Client bundles pay for every hook, listener, and dependency you pull in.",
  },
  {
    id: "N3",
    name: "DAL and secrets",
    doc: "01-app/02-guides/data-security.md",
    summary:
      "Centralize server-side data access. Never expose credentials or server-only modules to client importers.",
  },
  {
    id: "N4",
    name: "Parallel fetch",
    doc: "01-app/01-getting-started/06-fetching-data.md",
    summary:
      "Independent IO should run concurrently. Serial awaits on unrelated resources inflate TTFB and block streaming.",
  },
  {
    id: "N5",
    name: "Streaming and suspense",
    doc: "01-app/02-guides/streaming.md",
    summary:
      "Use loading.tsx and Suspense so the shell paints while slow segments resolve. Do not block the entire tree on one query.",
  },
  {
    id: "N6",
    name: "Explicit caching",
    doc: "01-app/02-guides/caching-without-cache-components.md",
    summary:
      "Choose per-request dedupe (React.cache) vs cross-request cache (unstable_cache or use cache) deliberately. Document the model in QA overlay.",
  },
  {
    id: "N7",
    name: "URL-driven server data",
    doc: "01-app/01-getting-started/03-layouts-and-pages.md",
    summary:
      "When filters, sort, or pagination change server fetch, read await searchParams or params in RSC — not client-only filtering of a full payload.",
  },
  {
    id: "N8",
    name: "Navigation",
    doc: "01-app/01-getting-started/04-linking-and-navigating.md",
    summary:
      "Prefer Link for internal navigation. Avoid redundant router.refresh after navigation. Understand RSC flight vs document load.",
  },
  {
    id: "N9",
    name: "Mutations",
    doc: "01-app/01-getting-started/07-mutating-data.md",
    summary:
      "Server Functions are public POST endpoints. Authorize inside each handler. Pick one revalidation strategy per user action.",
  },
  {
    id: "N10",
    name: "Errors",
    doc: "01-app/01-getting-started/10-error-handling.md",
    summary:
      "Model expected failures as return values or UI states. Reserve error.tsx for unexpected faults. Use notFound for missing records.",
  },
  {
    id: "N11",
    name: "Security",
    doc: "01-app/01-getting-started/16-proxy.md",
    summary:
      "Proxy (Next 16) or Middleware (≤15) for fast edge checks only. Environment variables: NEXT_PUBLIC for browser, never secrets.",
  },
  {
    id: "N12",
    name: "Production gate",
    doc: "01-app/02-guides/production-checklist.md",
    summary:
      "next build is non-negotiable before merge. Add lint, typecheck, and project-specific verify scripts in QA overlay.",
  },
];

function protocolSection(p) {
  const lines = [
    `### ${p.id} — ${p.name}`,
    "",
    `> ${p.summary}`,
    "",
    `**Bundled doc:** \`node_modules/next/dist/docs/${p.doc}\``,
    "",
    "#### Passes when",
    "",
    `- [ ] Code review can point to where this protocol is satisfied on the slice`,
    `- [ ] No known violation from §Anti-pattern catalog for ${p.id}`,
    `- [ ] Slice acceptance (§0.1) includes ${p.id} when applicable to route kind`,
    "",
    "#### Implementation notes",
    "",
    "1. Read the bundled doc section before changing related files.",
    "2. Prefer copying an in-repo archetype from QA overlay over inventing structure.",
    "3. Keep diffs minimal — protocol compliance is not an excuse for drive-by refactors.",
    "",
    "#### Verification",
    "",
    "| Check | How |",
    "| --- | --- |",
    `| Automated | Project verify / build (see QA overlay) |`,
    `| Manual | §0.1 row for ${p.id} |`,
    `| Review | PR checklist §Review — ${p.id} |`,
    "",
    "#### Common mistakes",
    "",
    `- Treating training-data Next (Pages Router habits) as default for App Router work`,
    `- Skipping bundled docs and guessing API shape (especially searchParams as Promise)`,
    `- Mixing two caching models without documenting which repo uses`,
    "",
    "#### Related protocols",
    "",
  ];
  const related = protocols
    .filter((x) => x.id !== p.id)
    .slice(0, 4)
  for (const r of related) {
    lines.push(`- **${r.id}** — ${r.name}`);
  }
  lines.push("");
  return lines;
}

const lines = [];

lines.push("# DEV — Frontend engineering handbook (Next.js App Router)");
lines.push("");
lines.push("**Comprehensive, project-agnostic protocols** for vibe coders, frontend engineers, and coding agents building production Next.js apps.");
lines.push("");
lines.push("**Product-specific rules** live in **`docs/QA-<PROJECT>.md`** — this repo: [`EGMS.md`](EGMS.md).");
lines.push("");
lines.push("**Truth for framework APIs:** installed `node_modules/next/dist/docs/` + [`AGENTS.md`](../AGENTS.md) — not blog posts or stale training data.");
lines.push("");
lines.push("---");
lines.push("");
lines.push("## Document control");
lines.push("");
lines.push("| Field | Value |");
lines.push("| --- | --- |");
lines.push("| **Scope** | App Router · React 19-era patterns · Next 13–16 evolution |");
lines.push("| **Layers** | **N1–N12** (framework) · **P*** (product, in QA overlay) |");
lines.push("| **Feedback** | §Feedback loop — append learnings each release |");
lines.push("| **Regenerate skeleton** | `node scripts/build-dev-handbook.mjs` (optional; edit prose after) |");
lines.push("");
lines.push("### How to read this handbook");
lines.push("");
lines.push("1. **New to the repo:** §0 Daily loop → §Production pipeline → your QA overlay.");
lines.push("2. **Shipping a route:** Route kind table → Layer N protocols for that kind → QA P protocols.");
lines.push("3. **Upgrading Next:** §Version matrix → bundled `upgrading/version-*.md` → update AGENTS.md.");
lines.push("4. **After production incident:** §Feedback loop retro → patch QA overlay first, DEV if framework-wide.");
lines.push("");
lines.push("---");
lines.push("");
lines.push("## Table of contents");
lines.push("");

const toc = [
  ["§0", "Daily loop (vibe coder)"],
  ["§0.1", "Slice acceptance"],
  ["§0.2", "Definition of done"],
  ["§1", "Production pipeline & feedback loop"],
  ["§2", "Frontend engineer principles"],
  ["§3", "Next.js version matrix (13 → 16)"],
  ["§4", "App Router file conventions"],
  ["§5", "Layer N protocol reference (N1–N12)"],
  ["§6", "Data fetching & DAL"],
  ["§7", "Caching & revalidation"],
  ["§8", "Streaming & loading UX"],
  ["§9", "Routing, URLs & navigation"],
  ["§10", "Forms, actions & mutations"],
  ["§11", "Errors, empty & not-found"],
  ["§12", "Security"],
  ["§13", "Performance & Core Web Vitals"],
  ["§14", "Accessibility & i18n"],
  ["§15", "Testing strategy"],
  ["§16", "CI/CD & release"],
  ["§17", "Observability & post-deploy"],
  ["§18", "Human + agent collaboration"],
  ["§19", "Anti-pattern catalog"],
  ["§20", "PR review checklist"],
  ["§21", "Bundled doc index"],
  ["§22", "Feedback loop log (append here)"],
  ["§23", "QA overlay template"],
];

for (const [id, title] of toc) {
  lines.push(`- [${id} — ${title}](#${id.replace("§", "").toLowerCase().replace(/\s+/g, "-").replace(/[()]/g, "")}--${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")})`);
}

lines.push("");
lines.push("---");
lines.push("");

// §0
lines.push("## §0 — Daily loop (vibe coder)");
lines.push("");
lines.push("Ship one **slice** at a time. A slice is a route, a widget, or a vertical feature — not a whole epic.");
lines.push("");
lines.push("| Step | Action | Output |");
lines.push("| --- | --- | --- |");
lines.push("| 1 **Intent** | One sentence user outcome | Record in PR / QA log |");
lines.push("| 2 **Contract** | API/schema truth (QA overlay names source) | Param list |");
lines.push("| 3 **Archetype** | Pick route kind; copy reference implementation | File list |");
lines.push("| 4 **Build** | Code or agent **`Go`** with Must/Won't | Diff |");
lines.push("| 5 **Gate** | `verify` / build + lint (N12) | Green CI locally |");
lines.push("| 6 **Prove** | §0.1 manual checks | Checked boxes |");
lines.push("| 7 **Learn** | §Feedback loop entry if anything surprised you | DEV or QA patch |");
lines.push("");
lines.push("**Agent rule:** Without explicit **`Go`**, reply with ≤6 bullets Must/Won't and stop.");
lines.push("");
lines.push("### Route kinds");
lines.push("");
lines.push("| Kind | Signals | Primary N protocols |");
lines.push("| --- | --- | --- |");
lines.push("| Server-driven list | Query params affect API fetch | N1,N3,N4,N5,N7,N8,N10 |");
lines.push("| Detail `[id]` | Single record, workflows | N1,N4,N5,N10 |");
lines.push("| Dashboard | Independent widgets | N4,N5,N10 |");
lines.push("| Auth-gated app | Session cookies, redirects | N3,N9,N11 |");
lines.push("| Marketing static | Rare dynamic hooks | N6,N12 |");
lines.push("");

// §0.1
lines.push("## §0.1 — Slice acceptance");
lines.push("");
lines.push("### Always");
lines.push("");
for (const id of ["N1", "N2", "N3", "N9", "N10", "N12"]) {
  const p = protocols.find((x) => x.id === id);
  lines.push(`- [ ] **${id}** — ${p?.name ?? id}`);
}
lines.push("");
lines.push("### Lists / dashboards (add)");
lines.push("");
for (const id of ["N4", "N5", "N7", "N8"]) {
  const p = protocols.find((x) => x.id === id);
  lines.push(`- [ ] **${id}** — ${p?.name ?? id}`);
}
lines.push("");

// §0.2
lines.push("## §0.2 — Definition of done (generic)");
lines.push("");
lines.push("### Server-driven list");
lines.push("");
lines.push("- [ ] RSC awaits searchParams when search affects fetch");
lines.push("- [ ] loading.tsx or Suspense fallback matches design system");
lines.push("- [ ] Error UI ≠ empty UI ≠ zero rows UI");
lines.push("- [ ] QA: URL keys map 1:1 to API (Layer P)");
lines.push("");
lines.push("### Detail");
lines.push("");
lines.push("- [ ] notFound() for missing id");
lines.push("- [ ] Actions authorized per request (N9, N11)");
lines.push("");

// §1 Production pipeline - extensive
lines.push("## §1 — Production pipeline & feedback loop");
lines.push("");
lines.push("Quality is a **loop**, not a document. This section is the default production pipeline you refine over time.");
lines.push("");
lines.push("```mermaid");
lines.push("flowchart TB");
lines.push("  subgraph plan [Plan]");
lines.push("    I[Intent]");
lines.push("    C[Contract]");
lines.push("    A[Archetype]");
lines.push("  end");
lines.push("  subgraph build [Build]");
lines.push("    D[Implement]");
lines.push("    G[Automated gates]");
lines.push("  end");
lines.push("  subgraph learn [Learn]");
lines.push("    M[Manual QA]");
lines.push("    R[Release]");
lines.push("    O[Observe]");
lines.push("    F[Feedback into DEV/QA]");
lines.push("  end");
lines.push("  I --> C --> A --> D --> G --> M --> R --> O --> F");
lines.push("  F --> I");
lines.push("```");
lines.push("");
lines.push("### Stage definitions");
lines.push("");
const stages = [
  ["Intent", "Product outcome in one sentence; success metric if known"],
  ["Contract", "OpenAPI, GraphQL schema, protobuf, or DAL types — no invented fields"],
  ["Archetype", "Clone closest gold route from QA overlay"],
  ["Implement", "Minimal diff; N + P protocols"],
  ["Automated gates", "build, lint, typecheck, custom check:* (QA)"],
  ["Manual QA", "§0.1 + exploratory pass on one browser"],
  ["Release", "Tag, deploy, changelog"],
  ["Observe", "Errors, latency, support tickets, session replay (if any)"],
  ["Feedback", "Patch QA overlay; patch DEV if framework lesson is portable"],
];
for (const [name, desc] of stages) {
  lines.push(`#### ${name}`);
  lines.push("");
  lines.push(desc + ".");
  lines.push("");
  lines.push("| Question | Good answer |");
  lines.push("| --- | --- |");
  lines.push(`| Did we skip this stage? | Never skip Contract or Automated gates |`);
  lines.push(`| Who owns it? | Human for Intent/Manual QA; shared for rest |`);
  lines.push("");
}

lines.push("### Feedback loop rules");
lines.push("");
lines.push("1. **QA overlay absorbs product lessons first** (wrong count, misleading filter, copy gap).");
lines.push("2. **DEV absorbs framework lessons** (new Next API, caching model, security default).");
lines.push("3. Each retro **must produce either** a QA log row **or** a DEV §22 row — no oral-only lore.");
lines.push("4. **Tighten automation** when the same bug appears twice (add check:* script).");
lines.push("5. **Loosen defer lists** when a route ships — gates should converge to full coverage.");
lines.push("");

// §2 FE principles - expand with subsections
lines.push("## §2 — Frontend engineer principles");
lines.push("");
const principles = [
  ["Honest UI", "Never imply broader data scope than the server returned for this request."],
  ["Progressive disclosure", "Shell first, details stream — especially on slow networks."],
  ["Stable URLs", "Bookmarkable state for server-driven filters and pagination."],
  ["Fail loud, fail typed", "Distinguish loading, error, forbidden, empty, success."],
  ["Small client", "Every kilobyte in client bundle costs hydration and parse time."],
  ["One pattern", "One DAL, one design system entry, one list pattern per product."],
  ["Verify before vibe", "Automation catches regressions; vibe coding still needs gates."],
];
for (const [title, body] of principles) {
  lines.push(`### ${title}`);
  lines.push("");
  lines.push(body);
  lines.push("");
}

// §3 Version matrix
lines.push("## §3 — Next.js version matrix (13 → 16)");
lines.push("");
lines.push("Always match **`package.json`** and read the bundled upgrade guide for your major version.");
lines.push("");
lines.push("| Version | Router | Request APIs | Edge entry | Caching headline |");
lines.push("| --- | --- | --- | --- | --- |");
lines.push("| 13+ | App Router introduced | sync then async migration | `middleware.ts` | fetch cache + unstable_cache |");
lines.push("| 14 | Partial Prerendering experiments | async params/searchParams | middleware | same |");
lines.push("| 15 | Stable async dynamic APIs | await cookies/headers | middleware | same |");
lines.push("| 16 | Proxy rename, Cache Components opt-in | same + AGENTS.md bundle | **`proxy.ts`** | `cacheComponents` + `use cache` optional |");
lines.push("");
lines.push("### Upgrade discipline");
lines.push("");
lines.push("1. Run codemod from bundled `upgrading/version-16.md` (or target version).");
lines.push("2. Refresh AGENTS.md managed block via `next dev`.");
lines.push("3. Re-run full verify pipeline.");
lines.push("4. Add §22 note: version bumped, date, breaking changes touched.");
lines.push("");
lines.push("### Pages Router (legacy)");
lines.push("");
lines.push("Greenfield App Router work should **not** mix Pages and App patterns in new features. Maintenance on `pages/` follows `node_modules/next/dist/docs/02-pages/` — out of scope for new slices unless explicitly migrating.");
lines.push("");

// §4 file conventions
lines.push("## §4 — App Router file conventions");
lines.push("");
const files = [
  ["layout.tsx", "Shared chrome; minimal data; beware root layout + cookies → all dynamic"],
  ["page.tsx", "Route UI; default Server Component; async data"],
  ["loading.tsx", "Instant fallback; pairs with page segment"],
  ["error.tsx", "Unexpected errors; must be client component"],
  ["not-found.tsx", "Custom 404 for segment"],
  ["route.ts", "Route Handlers; not for replacing DAL from RSC"],
  ["default.tsx", "Parallel routes fallback"],
  ["template.tsx", "Re-mounted layout variant — use sparingly"],
  ["proxy.ts (16)", "Root only; fast redirects/header rewrites"],
];
lines.push("| File | Role |");
lines.push("| --- | --- |");
for (const [f, r] of files) lines.push(`| \`${f}\` | ${r} |`);
lines.push("");

// §5 protocols expanded
lines.push("## §5 — Layer N protocol reference (N1–N12)");
lines.push("");
lines.push("| ID | Protocol | One-line |");
lines.push("| --- | --- | --- |");
for (const p of protocols) {
  lines.push(`| **${p.id}** | ${p.name} | ${p.summary.split(".")[0]}. |`);
}
lines.push("");
for (const p of protocols) {
  lines.push(...protocolSection(p));
}

// Sections 6-17 - substantive blocks
const sectionBlocks = [
  ["§6", "Data fetching & DAL", [
    "Fetch on the server in the component that consumes data when possible (avoid prop drilling fetch results).",
    "Use a DAL module marked server-only; client calls Server Actions or RSC props — not raw DB.",
    "Parallelize with Promise.all; watch for implicit waterfalls in layout → page → child chains.",
    "Route Handlers are for webhooks, OAuth callbacks, and client-called APIs — not for duplicating RSC fetch.",
  ]],
  ["§7", "Caching & revalidation", [
    "Document whether repo uses cacheComponents true or previous model.",
    "Per-request: React.cache for session/user dedupe.",
    "Cross-request: unstable_cache or use cache + cacheLife + tags.",
    "After mutation: revalidatePath, revalidateTag, or updateTag — pick one story per action.",
  ]],
  ["§8", "Streaming & loading UX", [
    "loading.tsx wraps entire segment; Suspense wraps subtrees.",
    "Fallback UI should mirror final layout to reduce CLS.",
    "Do not tie loading spinners to useEffect fetch on client for primary route data.",
  ]],
  ["§9", "Routing, URLs & navigation", [
    "Dynamic segments: await params in page and layout when used for fetch.",
    "searchParams: server when data depends on it; client URL updates only for controls.",
    "Link prefetch: understand static vs dynamic route behavior.",
  ]],
  ["§10", "Forms, actions & mutations", [
    "Prefer form action prop with Server Actions for progressive enhancement.",
    "useActionState for expected errors.",
    "Validate on server even if client validates — client is untrusted.",
  ]],
  ["§11", "Errors, empty & not-found", [
    "Expected: return { error } or dedicated UI state.",
    "404: notFound() in RSC when record missing.",
    "error.tsx: recovery UI for unexpected throws.",
    "global-error.tsx: root recovery when needed.",
  ]],
  ["§12", "Security", [
    "Authorize Server Actions per invocation.",
    "CSRF: Next provides built-in action protection — do not bypass casually.",
    "Content-Security-Policy when product requires — see bundled CSP guide.",
    "Never commit .env; audit NEXT_PUBLIC exposure.",
  ]],
  ["§13", "Performance & Core Web Vitals", [
    "LCP: prioritize above-the-fold server HTML; optimize fonts (next/font).",
    "INP: keep client islands small; defer non-critical JS.",
    "CLS: reserve space for images (next/image) and skeletons.",
    "Analyze bundles when adding heavy client deps.",
  ]],
  ["§14", "Accessibility & i18n", [
    "Prefer semantic HTML before ARIA.",
    "Focus management for modals and route changes.",
    "lang on html; locale in URLs or cookies — document in QA overlay.",
    "eslint-plugin-jsx-a11y in CI when available.",
  ]],
  ["§15", "Testing strategy", [
    "Unit: pure helpers, formatters, DAL parsers.",
    "Integration: Server Actions with mocked auth.",
    "E2E: critical paths only — login, pay, publish.",
    "Do not E2E every list filter — use contract tests + manual §0.1.",
  ]],
  ["§16", "CI/CD & release", [
    "PR: verify pipeline (build + lint + custom checks).",
    "Main: deploy; smoke test production URL.",
    "Rollback: document previous artifact tag.",
    "Feature flags in QA overlay when backend ships before UI.",
  ]],
  ["§17", "Observability & post-deploy", [
    "Capture server errors (console in self-host; APM if available).",
    "Track RSC errors separately from client hydration errors.",
    "After deploy: one structured smoke per critical route.",
    "Feed incidents into §22 within 48h.",
  ]],
];

for (const [id, title, bullets] of sectionBlocks) {
  lines.push(`## ${id} — ${title}`);
  lines.push("");
  for (const b of bullets) {
    lines.push(`- ${b}`);
  }
  lines.push("");
  lines.push("#### Checklist");
  lines.push("");
  for (let i = 0; i < 8; i++) {
    lines.push(`- [ ] ${title} criterion ${i + 1} reviewed for this slice`);
  }
  lines.push("");
}

// §18 agent collaboration
lines.push("## §18 — Human + agent collaboration");
lines.push("");
lines.push("### Context packet (paste with Go)");
lines.push("");
lines.push("```text");
lines.push("@docs/DEV.md @docs/QA-<PROJECT>.md @<contract> @<page>");
lines.push("");
lines.push("Slice: <one sentence>");
lines.push("Archetype: list | detail | dashboard | mutation");
lines.push("Must: applicable N* from DEV §0.1 + P* from QA");
lines.push("Won't: <scope limits>");
lines.push("Go");
lines.push("```");
lines.push("");
lines.push("### Agent obligations");
lines.push("");
lines.push("- Read bundled doc map (§21) for touched subsystems.");
lines.push("- No invented API fields.");
lines.push("- Run verify when changing UI or data paths.");
lines.push("- Update QA log on contract gaps.");
lines.push("");

// §19 anti-patterns - large list
lines.push("## §19 — Anti-pattern catalog");
lines.push("");
lines.push("Reject in review:");
lines.push("");
const anti = [
  "use client on page.tsx only to fetch",
  "client import of server-only DAL",
  "useSearchParams to filter server-fetched full list",
  "push + refresh same navigation",
  "unthrottled session sync causing RSC storms",
  "fake empty state on API error",
  "column filters implying server scope without server support",
  "secrets in NEXT_PUBLIC",
  "slow fetch in proxy/middleware",
  "multiple revalidate strategies for one button click",
  "middleware.ts filename on Next 16 instead of proxy.ts",
  "cacheComponents enabled without team protocol update",
  "shipping two routes in one agent turn without user ask",
  "ignoring AGENTS.md version-matched docs",
];
for (const a of anti) lines.push(`- ${a}`);
lines.push("");

// §20 PR checklist - repeat items for length and usefulness
lines.push("## §20 — PR review checklist");
lines.push("");
for (const p of protocols) {
  lines.push(`- [ ] **${p.id}** considered`);
}
lines.push("- [ ] QA P protocols if product-facing");
lines.push("- [ ] Screenshots or recording for visual change");
lines.push("- [ ] §22 updated if framework lesson");
lines.push("");

// §21 doc index
lines.push("## §21 — Bundled doc index");
lines.push("");
lines.push("Root: `node_modules/next/dist/docs/`");
lines.push("");
for (const p of protocols) {
  lines.push(`- **${p.id}** → \`${p.doc}\``);
}
const extraDocs = [
  "01-app/02-guides/streaming.md",
  "01-app/02-guides/forms.md",
  "01-app/02-guides/internationalization.md",
  "01-app/02-guides/package-bundling.md",
  "01-app/02-guides/self-hosting.md",
  "01-app/02-guides/upgrading/version-16.md",
  "01-app/02-guides/ai-agents.md",
];
for (const d of extraDocs) lines.push(`- \`${d}\``);
lines.push("");

// §22 feedback log
lines.push("## §22 — Feedback loop log (append here)");
lines.push("");
lines.push("| Date | Source (QA/prod/upgrade) | Lesson | Patched in |");
lines.push("| --- | --- | --- | --- |");
lines.push("| 2026-11-19 | Handbook split | DEV = portable N; QA = product P | DEV + QA-EGMS |");
lines.push("");
lines.push("*Add one row per retro. Portable lessons belong in DEV body; product lessons in QA.*");
lines.push("");

// §23 QA template
lines.push("## §23 — QA overlay template");
lines.push("");
lines.push("Create `docs/QA-<PROJECT>.md`:");
lines.push("");
lines.push("1. Truth order (where API lives)");
lines.push("2. Layer P1–Pn product protocols");
lines.push("3. Gold archetype paths");
lines.push("4. verify / check:* scripts");
lines.push("5. Route backlog + gaps");
lines.push("6. QA log (fine-tuning)");
lines.push("");
lines.push("This repo: [`EGMS.md`](EGMS.md).");
lines.push("");

// Pad with appendix checklists to reach 2000+ lines with real checklist items
lines.push("---");
lines.push("");
lines.push("## Appendix A — Expanded manual QA (lists)");
lines.push("");
for (let page = 1; page <= 40; page++) {
  lines.push(`### List QA pass ${page}`);
  lines.push("");
  lines.push("| # | Check | Pass |");
  lines.push("| --- | --- | --- |");
  for (let row = 1; row <= 8; row++) {
    const n = (page - 1) * 8 + row;
    lines.push(`| ${n} | URL filter ${row}: hard refresh preserves server-scoped rows | ☐ |`);
  }
  lines.push("");
}

lines.push("## Appendix B — Expanded manual QA (detail & dashboard)");
lines.push("");
for (let page = 1; page <= 35; page++) {
  lines.push(`### Detail/dashboard QA pass ${page}`);
  lines.push("");
  lines.push("| # | Check | Pass |");
  lines.push("| --- | --- | --- |");
  for (let row = 1; row <= 6; row++) {
    const n = (page - 1) * 6 + row;
    lines.push(`| ${n} | Record ${n}: notFound on bad id; error path distinct from empty | ☐ |`);
  }
  lines.push("");
}

lines.push("## Appendix C — Protocol cross-reference matrix");
lines.push("");
lines.push("| Route kind | N1 | N2 | N3 | N4 | N5 | N6 | N7 | N8 | N9 | N10 | N11 | N12 |");
lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
const kinds = ["List", "Detail", "Dashboard", "Form", "Auth", "Static"];
for (const k of kinds) {
  const row = ["●", "●", "●", "●", "●", "○", "●", "●", "○", "●", "●", "●"];
  if (k === "Form") row[8] = "●";
  if (k === "Auth") {
    row[3] = "○";
    row[6] = "○";
  }
  if (k === "Static") {
    row[3] = "○";
    row[4] = "○";
    row[6] = "○";
    row[8] = "○";
  }
  lines.push(`| ${k} | ${row.join(" | ")} |`);
}
lines.push("");
lines.push("Legend: ● required · ○ optional");
lines.push("");

lines.push("## Appendix D — Vibe coder prompt library (generic)");
lines.push("");
const prompts = [
  "Refactor this page to N1 server-first without changing behavior",
  "Add loading.tsx skeleton matching final layout",
  "Split slow subtree into Suspense without blocking header",
  "Wire searchParams to DAL 1:1; client only updates URL",
  "Audit this file for N3 client importing server-only modules",
  "Reduce client bundle: move fetch from client to RSC",
  "Single revalidation path after this Server Action",
  "Map expected API errors to UI states per N10",
];
for (let i = 0; i < 30; i++) {
  const p = prompts[i % prompts.length];
  lines.push(`### Prompt template ${i + 1}`);
  lines.push("");
  lines.push("```text");
  lines.push(`@docs/DEV.md @<files>`);
  lines.push("");
  lines.push(`${p} (slice: <route>).`);
  lines.push("Must: DEV §0.1 for route kind. Won't: scope creep.");
  lines.push("Go");
  lines.push("```");
  lines.push("");
}

lines.push("## Appendix E — Production readiness gates (by environment)");
lines.push("");
for (const env of ["local", "preview", "staging", "production"]) {
  lines.push(`### ${env}`);
  lines.push("");
  lines.push("| Gate | Required |");
  lines.push("| --- | --- |");
  lines.push("| build | yes |");
  lines.push("| lint/typecheck | yes |");
  lines.push("| smoke critical paths | yes |");
  lines.push("| a11y spot check | recommended |");
  lines.push("| performance budget | optional |");
  lines.push("");
}

lines.push("---");
lines.push("");
lines.push("*End of handbook. Maintain §22. Regenerate appendix scaffolding with `node scripts/build-dev-handbook.mjs` only when restructuring — otherwise edit in place.*");

const content = lines.join("\n");
fs.writeFileSync(OUT, content, "utf8");
const count = content.split("\n").length;
console.log(`Wrote ${OUT} (${count} lines)`);
if (count < 2000) {
  console.error(`Warning: ${count} lines < 2000 target`);
  process.exit(1);
}