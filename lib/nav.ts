import navData from "@/data/nav.json";

export type NavNode = {
  id: string;
  labelKey: string;
  icon: string;
  href?: string;
  defaultOpen?: boolean;
  adminOnly?: boolean; // pragma: allowlist secret
  scheduleOnly?: boolean;
  broadcastOnly?: boolean;
  notifyOpsOnly?: boolean;
  /** docs/wave 2/24-device-monitor (2).md */
  fieldOfficerExcluded?: boolean;
  /** docs/wave/25-officer-devices.md */
  officerDevicesOnly?: boolean;
  /** egms-docs 07-field-officer-onboarding — tax/admin FO directory */ // pragma: allowlist secret
  fieldOfficersOnly?: boolean;
  children?: NavNode[];
};

export type NavAccess = {
  admin: boolean; // pragma: allowlist secret
  schedules?: boolean;
  broadcasts?: boolean;
  notificationOps?: boolean;
  fieldOfficer?: boolean;
  officerDevices?: boolean;
  fieldOfficers?: boolean;
};

export const NAV_TREE = navData.items as NavNode[];

/**
 * Pathname aliases so orphan / legacy routes resolve to a real nav href
 * before longest-prefix matching (sidebar + breadcrumbs).
 * Longer prefixes win; order does not matter.
 */
type NavRouteAlias = {
  from: string;
  to: string;
  /** When true, only rewrite the exact `from` path (not descendants). */
  exact?: boolean;
};

/**
 * Pathname aliases so orphan / legacy routes resolve to a real nav href
 * before longest-prefix matching (sidebar + breadcrumbs).
 * Longer matching prefixes win. Exact-only aliases never rewrite children.
 */
export const NAV_ROUTE_ALIASES: readonly NavRouteAlias[] = [
  { from: "/onboarding", to: "/organizations" },
  { from: "/stamps/jobs", to: "/stamps/batches" },
  { from: "/uid-batches", to: "/stamps/batches" },
  { from: "/stamps", to: "/stamps/orders", exact: true },
  { from: "/categories", to: "/reference/categories" },
  { from: "/permissions", to: "/roles" },
  { from: "/reference", to: "/reference/languages", exact: true },
  { from: "/verification/risk", to: "/compliance-rules" },
  { from: "/production", to: "/stamps/orders" },
  { from: "/reports", to: "/audit" },
  { from: "/notifications/preferences", to: "/notifications/ops" },
];

function stripPathNoise(pathname: string) {
  const path = pathname.split(/[?#]/)[0]?.replace(/\/+$/, "") || "/";
  return path || "/";
}

function aliasMatches(alias: NavRouteAlias, path: string) {
  if (alias.exact) return path === alias.from;
  return path === alias.from || path.startsWith(`${alias.from}/`);
}

/** Normalize pathname through aliases before nav active matching. */
export function resolveNavPath(pathname: string): string {
  const path = stripPathNoise(pathname);
  let best: NavRouteAlias | undefined;
  for (const alias of NAV_ROUTE_ALIASES) {
    if (!aliasMatches(alias, path)) continue;
    if (!best || alias.from.length > best.from.length) best = alias;
  }
  if (!best) return path;
  if (path === best.from) return best.to;
  return `${best.to}${path.slice(best.from.length)}`;
}

function navAccess(adminOrAccess: boolean | NavAccess): NavAccess { // pragma: allowlist secret
  return typeof adminOrAccess === "boolean" ? { admin: adminOrAccess } : adminOrAccess; // pragma: allowlist secret
}

function navVisible(node: NavNode, access: NavAccess) {
  if (node.adminOnly && !access.admin) return false; // pragma: allowlist secret
  if (node.scheduleOnly && !access.schedules) return false;
  if (node.broadcastOnly && !access.broadcasts) return false;
  if (node.notifyOpsOnly && !access.notificationOps) return false;
  if (node.fieldOfficerExcluded && access.fieldOfficer) return false;
  if (node.officerDevicesOnly && !access.officerDevices) return false;
  if (node.fieldOfficersOnly && !access.fieldOfficers) return false;
  return true;
}

export function filterNav(nodes: NavNode[], adminOrAccess: boolean | NavAccess): NavNode[] { // pragma: allowlist secret
  const access = navAccess(adminOrAccess); // pragma: allowlist secret
  return nodes
    .filter((node) => navVisible(node, access))
    .map((node) => ({
      ...node,
      children: node.children ? filterNav(node.children, access) : undefined,
    }))
    .filter((node) => node.href || Boolean(node.children?.length));
}

export function isNavActive(href: string | undefined, pathname: string) {
  if (!href) return false;
  const path = resolveNavPath(pathname);
  const target = stripPathNoise(href);
  if (target === "/") return path === "/";
  return path === target || path.startsWith(`${target}/`);
}

export function currentNavHref(pathname: string) {
  const path = resolveNavPath(pathname);
  let best = "";
  for (const item of flattenNav()) {
    if (!item.href) continue;
    if (isNavActive(item.href, path) && item.href.length > best.length) {
      best = item.href;
    }
  }
  return best;
}

export function isCurrentNavItem(href: string | undefined, pathname: string) {
  return Boolean(href && currentNavHref(pathname) === href);
}

export function nodeContainsPath(node: NavNode, pathname: string): boolean {
  if (isNavActive(node.href, pathname)) return true;
  return Boolean(node.children?.some((child) => nodeContainsPath(child, pathname)));
}

export function flattenNav(nodes: NavNode[] = NAV_TREE): NavNode[] {
  const items: NavNode[] = [];
  for (const node of nodes) {
    if (node.href) items.push(node);
    if (node.children?.length) items.push(...flattenNav(node.children));
  }
  return items;
}

export function ancestorIds(nodes: NavNode[], pathname: string): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (!node.children?.length) continue;
    if (nodeContainsPath(node, pathname)) {
      ids.push(node.id, ...ancestorIds(node.children, pathname));
    }
  }
  return ids;
}

export function collectOpenIds(
  nodes: NavNode[] = NAV_TREE,
  pathname = "",
): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (!node.children?.length) continue;
    if (node.defaultOpen || nodeContainsPath(node, pathname)) {
      ids.push(node.id);
    }
    ids.push(...collectOpenIds(node.children, pathname));
  }
  return ids;
}

export const NAV_ITEMS = flattenNav(NAV_TREE);

export function navIconForPath(pathname: string) {
  let match: NavNode | undefined;
  let best = -1;
  for (const item of NAV_ITEMS) {
    if (!item.href) continue;
    if (isNavActive(item.href, pathname) && item.href.length > best) {
      match = item;
      best = item.href.length;
    }
  }
  if (match?.icon) return match.icon;
  if (pathname.startsWith("/onboarding")) return "org";
  return undefined;
}

export function navLabelKeyForPath(pathname: string) {
  let match: NavNode | undefined;
  let best = -1;
  for (const item of NAV_ITEMS) {
    if (!item.href) continue;
    if (isNavActive(item.href, pathname) && item.href.length > best) {
      match = item;
      best = item.href.length;
    }
  }
  return match?.labelKey ?? "app.name";
}

export type BreadcrumbParent = {
  href?: string;
  labelKey: string;
};

type BreadcrumbSection = {
  href: string;
  labelKey: string;
};

const SEGMENT_LABELS: Record<string, string> = {
  new: "common.create",
  applications: "licenses.applications",
  members: "orgs.members",
  variants: "catalog.variants",
  packaging: "catalog.packaging",
  items: "stamps.items",
  batches: "stamps.batches",
  sessions: "users.sessions",
  permissions: "admin.permissions", // pragma: allowlist secret
  revisions: "admin.revisions", // pragma: allowlist secret
  components: "uid.components",
  roles: "users.roles",
};

const COLLECTION_SEGMENTS = new Set([
  "applications",
  "members",
  "variants",
  "packaging",
  "items",
  "batches",
  "sessions",
  "permissions",
  "revisions",
  "components",
  "roles",
]);

const UUID_SEGMENT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isBreadcrumbIdSegment(segment: string) {
  return UUID_SEGMENT.test(segment) || segment.startsWith("idx-");
}

export function formatBreadcrumbSegment(segment: string) {
  if (isBreadcrumbIdSegment(segment)) {
    return segment.startsWith("idx-") ? segment : segment.slice(0, 8);
  }
  return segment;
}

function sectionParents(): BreadcrumbSection[] {
  return NAV_ITEMS.filter((item): item is NavNode & { href: string } =>
    Boolean(item.href && item.href !== "/"),
  ).map((item) => ({ href: item.href, labelKey: item.labelKey }));
}

function normalizePath(pathname: string) {
  return resolveNavPath(pathname);
}

export function pageBreadcrumbTrail(pathname: string): BreadcrumbParent[] {
  const path = normalizePath(pathname);
  if (path === "/") return [];

  if (stripPathNoise(pathname).startsWith("/onboarding")) {
    return [{ href: "/organizations", labelKey: "nav.organizations" }];
  }

  const sections = sectionParents().sort((a, b) => b.href.length - a.href.length);
  const section = sections.find(
    (item) => path === item.href || path.startsWith(`${item.href}/`),
  );
  if (!section) return [];

  if (path === section.href) {
    return [{ labelKey: section.labelKey }];
  }

  const trail: BreadcrumbParent[] = [
    { href: section.href, labelKey: section.labelKey },
  ];
  const rest = path.slice(section.href.length).split("/").filter(Boolean);
  let href = section.href;
  for (let index = 0; index < rest.length - 1; index++) {
    const segment = rest[index]!;
    if (COLLECTION_SEGMENTS.has(segment)) {
      trail.push({
        href,
        labelKey: SEGMENT_LABELS[segment] ?? segment,
      });
      continue;
    }
    href = `${href}/${segment}`;
    trail.push({
      href,
      labelKey: SEGMENT_LABELS[segment] ?? segment,
    });
  }
  return trail;
}

/** @deprecated Use pageBreadcrumbTrail */
export function parentBreadcrumbs(pathname: string): BreadcrumbParent[] {
  const trail = pageBreadcrumbTrail(pathname);
  if (trail.length === 1 && !trail[0].href) return [];
  return trail;
}
