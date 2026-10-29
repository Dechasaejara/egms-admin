import type { Locale } from "@/lib/i18n";
import type { SearchHit } from "@/lib/api/types";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";

const CATEGORY_FALLBACK_PATHS: Record<string, (id: string) => string> = {
  organization: (id) => `/organizations/${id}`,
  facility: (id) => `/facilities/${id}`,
  license: (id) => `/licenses/${id}`,
  product: (id) => `/catalog/${id}`,
  stamp: (id) => `/inventory/${id}`,
  batch: (id) => stampBatchPath(id),
  stamp_batch: (id) => stampBatchPath(id),
  stamp_order: (id) => stampOrderPath(id),
  uid_batch: (id) => stampJobPath(id),
  uid_generation_batch: (id) => stampJobPath(id),
  compliance_case: (id) => `/compliance/cases/${id}`,
  compliance_alert: (id) => `/compliance/alerts/${id}`,
  field_officer: (id) => `/users/${id}`,
  user: (id) => `/users/${id}`,
};

function categoryKey(category: string) {
  return category.trim().toLowerCase().replace(/-/g, "_");
}

function idFrom(path: string, pattern: RegExp) {
  const match = path.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

function pathFromDeepLink(path: string, category: string) {
  let pathname = path.split("?")[0]?.split("#")[0] ?? path;
  try {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      pathname = new URL(path).pathname;
    }
  } catch {
    pathname = path;
  }
  pathname = pathname.replace(/^\/api\/v\d+/, "");

  const uidJob = idFrom(pathname, /^\/uid-batches\/([^/]+)/);
  if (uidJob) return stampJobPath(uidJob);

  const stampBatch = idFrom(pathname, /^\/stamp-batches\/([^/]+)/);
  if (stampBatch) return stampBatchPath(stampBatch);

  const stampOrder = idFrom(pathname, /^\/stamp-orders\/([^/]+)/);
  if (stampOrder) return stampOrderPath(stampOrder);

  const stampUid = idFrom(pathname, /^\/stamps\/uid\/([^/]+)/);
  if (stampUid) return `/inventory/${encodeURIComponent(stampUid)}`;

  const bareStamp = idFrom(pathname, /^\/stamps\/([^/]+)$/);
  if (bareStamp && !["orders", "batches", "jobs", "dot-code"].includes(bareStamp)) {
    if (category === "uid_batch" || category === "uid_generation_batch") {
      return stampJobPath(bareStamp);
    }
    return `/inventory/${bareStamp}`;
  }

  const product = idFrom(pathname, /^\/products\/([^/]+)/);
  if (product) return `/catalog/${product}`;

  if (pathname.startsWith("/") && !pathname.startsWith("/uid-batches/")) return pathname;
  return null;
}

export function searchResultHref(hit: SearchHit) {
  const category = categoryKey(hit.category);
  const fallback = CATEGORY_FALLBACK_PATHS[category];
  if (hit.deepLink) {
    const mapped = pathFromDeepLink(hit.deepLink, category);
    if (mapped) return mapped;
  }
  if (fallback && hit.resourceId) return fallback(hit.resourceId);
  return "/";
}

export function searchResultTitle(hit: SearchHit, locale: Locale) {
  const primary =
    locale === "am" ? hit.titleAm || hit.titleEn : hit.titleEn || hit.titleAm;
  return primary ?? hit.highlight ?? hit.resourceId.slice(0, 8);
}

export function groupSearchHits(hits: SearchHit[]) {
  const groups = new Map<string, SearchHit[]>();
  for (const hit of hits) {
    const bucket = groups.get(hit.category) ?? [];
    bucket.push(hit);
    groups.set(hit.category, bucket);
  }
  return groups;
}
