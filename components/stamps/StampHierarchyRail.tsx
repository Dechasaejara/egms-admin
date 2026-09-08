import Link from "next/link";
import type { StampCrumb } from "@/lib/stamp-nav";
import { t, type Locale } from "@/lib/i18n";

export function StampBreadcrumb({
  locale,
  crumbs,
}: {
  locale: Locale;
  crumbs: StampCrumb[];
}) {
  if (!crumbs.length) return null;

  return (
    <nav className="page-crumb" aria-label={t(locale, "common.breadcrumb")}>
      <ol>
        {crumbs.map((crumb, index) => {
          const isCurrent = !crumb.href || index === crumbs.length - 1;
          return (
            <li
              key={`${crumb.label}-${index}`}
              className={isCurrent && !crumb.href ? "page-crumb-current" : undefined}
              aria-current={isCurrent && !crumb.href ? "page" : undefined}
            >
              {crumb.href && index < crumbs.length - 1 ? (
                <Link href={crumb.href} className="page-crumb-link">
                  {crumb.label}
                </Link>
              ) : (
                <span className={isCurrent ? "page-crumb-current" : "page-crumb-muted"}>
                  {crumb.label}
                </span>
              )}
              {index < crumbs.length - 1 ? (
                <span className="page-crumb-sep" aria-hidden>
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function StampHierarchyRail({
  locale,
  crumbs,
}: {
  locale: Locale;
  crumbs: StampCrumb[];
}) {
  const ancestors = crumbs.filter((crumb) => crumb.href);
  if (ancestors.length < 2) return null;

  return (
    <nav
      className="stamp-hierarchy-rail"
      aria-label={t(locale, "stamps.hierarchyTrail")}
    >
      <ol className="stamp-hierarchy-rail-list">
        {ancestors.map((crumb, index) => (
          <li key={`${crumb.href}-${index}`} className="stamp-hierarchy-rail-item">
            {index > 0 ? (
              <span className="stamp-hierarchy-rail-sep" aria-hidden>
                ›
              </span>
            ) : null}
            <Link href={crumb.href!} className="page-crumb-link">
              {crumb.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
