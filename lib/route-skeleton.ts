const EXACT_LIST_PATHS = new Set([
  "/",
  "/audit",
  "/catalog",
  "/reference/categories",
  "/compliance-rules",
  "/inspection-templates",
  "/compliance/alerts",
  "/compliance/cases",
  "/compliance/reports",
  "/designer",
  "/excise-tariffs",
  "/facilities",
  "/feature-flags",
  "/inventory",
  "/jobs",
  "/licenses",
  "/onboarding",
  "/organizations",
  "/production",
  "/providers",
  "/reference",
  "/reference/languages",
  "/reference/units",
  "/reference/marking-types",
  "/reference/ports",
  "/reference/regions",
  "/reference/zones",
  "/reference/woredas",
  "/reference/kebeles",
  "/reports",
  "/roles",
  "/stamps",
  "/stamps/batches",
  "/stamps/jobs",
  "/stamps/orders",
  "/system-config",
  "/templates",
  "/uid-batches",
  "/uid-policies",
  "/users",
  "/field-officers",
  "/verification/analytics",
  "/workflows",
]);

export function normalizeRoutePath(pathname: string) {
  return pathname.split("?")[0]?.replace(/\/+$/, "") || "/";
}

export function isDetailRoute(pathname: string) {
  const path = normalizeRoutePath(pathname);
  if (EXACT_LIST_PATHS.has(path)) return false;
  if (path.endsWith("/new")) return false;

  const segments = path.split("/").filter(Boolean);
  if (segments.length < 2) return false;

  if (segments[0] === "reference" && segments.length === 2) {
    return false;
  }

  return true;
}
