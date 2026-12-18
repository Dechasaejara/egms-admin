import fs from "node:fs";

const cssPath = "app/globals.css";
let css = fs.readFileSync(cssPath, "utf8");
const beforeLen = css.length;

const footKeep = `/* EGMS sidebar footer art (Mehbub AppLayout footer slot) */
.agency-sidebar-collapsed .sidebar-foot {
  display: none;
}

.sidebar-foot {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  min-height: 7.25rem;
  max-height: 8.5rem;
  margin-top: 0;
  overflow: hidden;
  pointer-events: none;
  border-top: 1px solid color-mix(in srgb, white 8%, transparent);
}

.sidebar-foot-art {
  position: absolute;
  inset: 0;
}

.sidebar-foot-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
  opacity: 0.5;
  transform: scale(1.04);
  mask-image: linear-gradient(to top, black 22%, transparent 96%);
}

.sidebar-foot::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    var(--sidebar-bg) 0%,
    color-mix(in srgb, var(--sidebar-bg) 78%, transparent) 48%,
    transparent 100%
  );
}

.sidebar-foot-motto {
  position: absolute;
  z-index: 1;
  inset-inline: 0.9rem;
  bottom: 0.85rem;
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.35;
  color: var(--sidebar-fg);
  text-shadow: 0 1px 10px rgb(0 0 0 / 0.35);
}

`;

const createBtnKeep = `/* Create CTA — shared by Button variant="create" */
.create-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--btn-icon-gap);
  box-sizing: border-box;
  min-height: var(--btn-h-md);
  height: var(--btn-h-md);
  padding: 0 var(--btn-px-md);
  border: 1px solid transparent;
  border-radius: var(--btn-radius-md);
  font-size: 0.8125rem;
  font-weight: var(--btn-font-weight);
  line-height: 1.2;
  letter-spacing: 0.01em;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  isolation: isolate;
  -webkit-font-smoothing: antialiased;
  border-color: transparent;
  background: var(--primary);
  color: var(--on-primary);
  transition:
    background-color var(--motion) var(--ease),
    border-color var(--motion) var(--ease),
    color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease),
    transform var(--motion) var(--ease);
}

.create-btn-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--btn-icon-size);
  height: var(--btn-icon-size);
  line-height: 0;
  border-radius: var(--radius-card);
  background: color-mix(in srgb, var(--on-primary) 16%, transparent);
}

.create-btn-icon svg {
  display: block;
  width: var(--btn-icon-size);
  height: var(--btn-icon-size);
  flex-shrink: 0;
}

.create-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--brand-ring);
}

.create-btn:disabled {
  opacity: var(--btn-disabled-opacity);
  cursor: not-allowed;
  box-shadow: none;
}

.create-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--primary) 88%, black);
}

.create-btn:active:not(:disabled) {
  background: var(--primary-dark);
  transform: scale(0.98);
}

.data-grid-create-btn {
  width: auto;
}

.data-grid-toolbar-end .create-btn {
  flex-shrink: 0;
}

.page-header-record .page-header-actions .create-btn {
  width: 100%;
}

@media (min-width: 48rem) {
  .page-header-record .page-header-actions .create-btn {
    width: auto;
  }
}

`;

function replaceBetween(src, startMarker, endMarker, replacement) {
  const start = src.indexOf(startMarker);
  if (start < 0) throw new Error("start not found: " + startMarker.slice(0, 80));
  const end = src.indexOf(endMarker, start + startMarker.length);
  if (end < 0) throw new Error("end not found: " + endMarker.slice(0, 80));
  return src.slice(0, start) + replacement + src.slice(end);
}

css = replaceBetween(css, ".sidebar {\n", ".page-crumb {\n", footKeep);

{
  const start = css.indexOf("\n.sidebar-rail-head {\n");
  if (start < 0) throw new Error("sidebar-rail-head not found");
  const key = "\n@keyframes mobile-nav-in {";
  const keyStart = css.indexOf(key, start);
  if (keyStart < 0) throw new Error("keyframes mobile-nav-in not found");
  let i = keyStart + key.length;
  let depth = 1;
  while (i < css.length && depth > 0) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") depth--;
    i++;
  }
  while (css[i] === "\n") i++;
  css = css.slice(0, start + 1) + css.slice(i);
}

css = replaceBetween(
  css,
  "/* Crown UI button system — shared by .btn and .create-btn */\n",
  "/* Mehbub dialog chrome omits viewport centering — restore modal placement (top layer). */\n",
  createBtnKeep,
);

css = css.replace(
  `.ui-icon-sm,
.btn-icon svg,
.create-btn-icon svg {`,
  `.ui-icon-sm,
.create-btn-icon svg {`,
);

css = css.replace(
  `.stat-icon svg,
.nav-item-icon svg,
.header-chrome-icon,
.header-chrome-menu-icon,
.shell-toggle-icon {`,
  `.stat-icon svg,
.header-chrome-icon,
.header-chrome-menu-icon {`,
);

css = css.replace(
  `@media (prefers-reduced-motion: reduce) {
  .btn,
  .create-btn,
  .field,
  .card,
  .card-interactive,
  .nav-item,
  .icon-tile,`,
  `@media (prefers-reduced-motion: reduce) {
  .create-btn,
  .field,
  .card,
  .card-interactive,
  .icon-tile,`,
);

css = css.replace(
  `.header-chrome-signout-form .btn {`,
  `.header-chrome-signout-form .agency-button {`,
);

css = css.replace(
  `  .page-header-record .page-header-actions .btn,
  .page-header-record .page-header-actions .create-btn {`,
  `  .page-header-record .page-header-actions .create-btn {`,
);

css = css.replaceAll(
  `a:not(.btn):not(.create-btn):not(.nav-item):not(.header-chrome-menu-item)`,
  `a:not(.create-btn):not(.header-chrome-menu-item):not(.agency-button)`,
);

const dropBlocks = [
  `.detail-layout-aside .detail-workflow-stack .btn-ghost,
.detail-layout-aside .detail-workflow-stack .btn-secondary {
  justify-content: center;
  min-height: var(--touch);
  border: 1px solid var(--border);
  border-radius: var(--radius-soft);
  background: var(--background-canvas);
  color: var(--foreground);
  box-shadow: none;
}

.detail-layout-aside .detail-workflow-stack .btn-ghost:hover:not(:disabled),
.detail-layout-aside .detail-workflow-stack .btn-secondary:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--primary) 35%, var(--border));
  background: var(--primary-surface);
  color: var(--primary);
  box-shadow: none;
}

`,
  `.detail-layout-aside .detail-workflow-stack .btn {
  width: 100%;
  justify-content: center;
}

`,
  `.lifecycle-form .btn,
.detail-workflow-stack .workflow-form .btn,
.detail-workflow-stack .lifecycle-form .btn {
  width: 100%;
}

`,
  `.detail-workflow-stack .lifecycle-next-step .btn {
  width: 100%;
  min-height: var(--touch);
  border-radius: var(--radius-soft);
}

`,
];

for (const block of dropBlocks) {
  if (!css.includes(block)) {
    console.warn("drop block not found:\n" + block.slice(0, 80));
  } else {
    css = css.replace(block, "");
  }
}

const typoOld = `.label,
.nav-item,
.nav-item-child,
.detail-tab,
.btn,
.create-btn,
.data-grid-toolbar-btn {
  font-weight: var(--weight-ui);
  letter-spacing: 0;
}

.nav-item,
.detail-tab,
.btn,
.create-btn {
  font-size: var(--text-body);
}

.nav-item-child {
  font-size: var(--text-label);
}

.nav-item-current,
.nav-item-current-sub,
.nav-item-section,
:is(.sidebar, .mobile-nav-drawer) .nav-item-current,
:is(.sidebar, .mobile-nav-drawer) .nav-item-current-sub,
:is(.sidebar, .mobile-nav-drawer) .nav-item-section,
.detail-tab[aria-selected="true"] {
  font-weight: var(--weight-title);
}

.sidebar .sidebar-brand-product {
  font-size: var(--text-body);
  font-weight: var(--weight-title);
  letter-spacing: -0.02em;
  text-transform: none;
  color: var(--sidebar-fg);
}

.sidebar .sidebar-brand-title {
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0;`;

const typoNew = `.label,
.detail-tab,
.create-btn,
.data-grid-toolbar-btn {
  font-weight: var(--weight-ui);
  letter-spacing: 0;
}

.detail-tab,
.create-btn {
  font-size: var(--text-body);
}

.detail-tab[aria-selected="true"] {
  font-weight: var(--weight-title);
}

.agency-sidebar .agency-sidebar-brand-product {
  font-size: var(--text-body);
  font-weight: var(--weight-title);
  letter-spacing: -0.02em;
  text-transform: none;
  color: var(--sidebar-fg);
}

.agency-sidebar .agency-sidebar-brand-title {
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0;`;

if (!css.includes(typoOld)) {
  console.warn("typography block not found exactly — scanning nearby");
  const idx = css.indexOf(".nav-item,\n.nav-item-child,");
  console.warn("idx", idx);
} else {
  css = css.replace(typoOld, typoNew);
}

fs.writeFileSync(cssPath, css);

const counts = {
  beforeBytes: beforeLen,
  afterBytes: css.length,
  savedBytes: beforeLen - css.length,
  afterLines: css.split("\n").length,
  btnClass: (css.match(/\.btn\b/g) || []).length,
  sidebarNonFoot: (css.match(/\.sidebar(?!-foot)/g) || []).length,
  navItem: (css.match(/\.nav-item/g) || []).length,
  mobileNav: (css.match(/mobile-nav/g) || []).length,
  shellToggle: (css.match(/shell-toggle/g) || []).length,
};

console.log(JSON.stringify(counts, null, 2));

if (counts.btnClass || counts.navItem || counts.mobileNav || counts.shellToggle) {
  const lines = css.split("\n");
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    if (
      /\.btn\b/.test(line) ||
      /\.nav-item/.test(line) ||
      /mobile-nav/.test(line) ||
      /shell-toggle/.test(line) ||
      (/\.sidebar/.test(line) && !/\.sidebar-foot/.test(line))
    ) {
      console.log(`${n + 1}: ${line.trim()}`);
    }
  }
}
