import navData from "@/data/nav.json";

export type NavNode = {
  id: string;
  labelKey: string;
  icon: string;
  href?: string;
  defaultOpen?: boolean;
  adminOnly?: boolean;
  children?: NavNode[];
};

export const NAV_TREE = navData.items as NavNode[];

export function filterNav(nodes: NavNode[], admin: boolean): NavNode[] {
  return nodes
    .filter((node) => !node.adminOnly || admin)
    .map((node) => ({
      ...node,
      children: node.children ? filterNav(node.children, admin) : undefined,
    }))
    .filter((node) => node.href || Boolean(node.children?.length));
}

export function isNavActive(href: string | undefined, pathname: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function currentNavHref(pathname: string) {
  let best = "";
  for (const item of flattenNav()) {
    if (!item.href) continue;
    if (isNavActive(item.href, pathname) && item.href.length > best.length) {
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
};

function sectionParents(): BreadcrumbSection[] {
  return NAV_ITEMS.filter((item): item is NavNode & { href: string } =>
    Boolean(item.href && item.href !== "/"),
  ).map((item) => ({ href: item.href, labelKey: item.labelKey }));
}

function normalizePath(pathname: string) {
  const path = pathname.split("?")[0].replace(/\/+$/, "");
  return path || "/";
}

export function pageBreadcrumbTrail(pathname: string): BreadcrumbParent[] {
  const path = normalizePath(pathname);
  if (path === "/") return [];

  if (path.startsWith("/onboarding")) {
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
  const known = new Set(sections.map((item) => item.href));
  const rest = path.slice(section.href.length).split("/").filter(Boolean);
  let href = section.href;
  for (const segment of rest.slice(0, -1)) {
    href = `${href}/${segment}`;
    trail.push({
      href: known.has(href) ? href : undefined,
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
