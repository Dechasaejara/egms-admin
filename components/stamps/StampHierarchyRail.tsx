import Link from "next/link";
import { AppBreadcrumb } from "@/components/ui/AppBreadcrumb";
import type { StampCrumb } from "@/lib/stamp-nav";
import { t, type Locale } from "@/lib/i18n";

function stampCrumbItems(crumbs: StampCrumb[]) {
  return crumbs.map((crumb, index) => {
    const isLast = index === crumbs.length - 1;
    const href = crumb.href && index < crumbs.length - 1 ? crumb.href : undefined;
    return { label: crumb.label, href };
  });
}

export function StampBreadcrumb({
  locale,
  crumbs,
}: {
  locale: Locale;
  crumbs: StampCrumb[];
}) {
  return (
    <AppBreadcrumb
      ariaLabel={t(locale, "common.breadcrumb")}
      items={stampCrumbItems(crumbs)}
      className="page-header-crumb"
      homeIconMuted={false}
    />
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
            <Link href={crumb.href!} className="agency-breadcrumb-link">
              {crumb.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}