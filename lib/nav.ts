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

const EXTRA_SECTIONS: BreadcrumbSection[] = [
  { href: "/organizations", labelKey: "nav.organizations" },
  { href: "/facilities", labelKey: "nav.facilities" },
  { href: "/catalog", labelKey: "nav.products" },
  { href: "/licenses", labelKey: "nav.licenses" },
];

const SEGMENT_LABELS: Record<string, string> = {
  new: "common.create",
  applications: "licenses.applications",
  cases: "nav.cases",
};

function sectionParents(): BreadcrumbSection[] {
  return [
    ...NAV_ITEMS.filter((item): item is NavNode & { href: string } =>
      Boolean(item.href && item.href !== "/"),
    ).map((item) => ({ href: item.href, labelKey: item.labelKey })),
    ...EXTRA_SECTIONS,
  ];
}

function normalizePath(pathname: string) {
  const path = pathname.split("?")[0].replace(/\/+$/, "");
  return path || "/";
}

export function parentBreadcrumbs(pathname: string): BreadcrumbParent[] {
  const path = normalizePath(pathname);
  if (path === "/") return [];

  const sections = sectionParents().sort((a, b) => b.href.length - a.href.length);
  const parent = sections.find(
    (section) => path === section.href || path.startsWith(`${section.href}/`),
  );
  if (!parent || path === parent.href) return [];

  const known = new Set(sections.map((section) => section.href));
  const crumbs: BreadcrumbParent[] = [parent];
  const rest = path.slice(parent.href.length).split("/").filter(Boolean);
  let href = parent.href;
  for (const segment of rest.slice(0, -1)) {
    href = `${href}/${segment}`;
    crumbs.push({
      href: known.has(href) ? href : undefined,
      labelKey: SEGMENT_LABELS[segment] ?? segment,
    });
  }
  return crumbs;
}
