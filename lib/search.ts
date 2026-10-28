import type { Locale } from "@/lib/i18n";
import type { SearchHit } from "@/lib/api/types";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";

const DEEP_LINK_REWRITES: Array<[RegExp, string]> = [
  [/^\/products\//, "/catalog/"],
  [/^\/stamp-orders\//, "/stamps/orders/"],
  [/^\/uid-batches\//, "/stamps/batches/"],
];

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
  compliance_case: (id) => `/compliance/cases/${id}`,
  compliance_alert: (id) => `/compliance/alerts/${id}`,
  field_officer: (id) => `/users/${id}`,
  user: (id) => `/users/${id}`,
};

function rewriteDeepLink(path: string) {
  let next = path;
  for (const [pattern, replacement] of DEEP_LINK_REWRITES) {
    next = next.replace(pattern, replacement);
  }
  return next;
}

export function searchResultHref(hit: SearchHit) {
  if (hit.deepLink?.startsWith("/")) {
    return rewriteDeepLink(hit.deepLink);
  }
  const fallback = CATEGORY_FALLBACK_PATHS[hit.category];
  if (fallback && hit.resourceId) return fallback(hit.resourceId);
  return hit.deepLink ?? "/";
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
