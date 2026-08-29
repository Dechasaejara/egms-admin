import { headers } from "next/headers";
import Link from "next/link";
import { pageBreadcrumbTrail } from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

function crumbLabel(locale: Locale, labelKey: string) {
  return labelKey.includes(".") ? t(locale, labelKey) : labelKey;
}

export async function PageBreadcrumb({
  locale,
  current,
}: {
  locale?: Locale;
  current?: string;
}) {
  const resolved = locale ?? (await getLocale());
  const pathname = (await headers()).get("x-pathname") ?? "/";
  const trail = pageBreadcrumbTrail(pathname);
  if (!trail.length) return null;

  const listPage = trail.length === 1 && !trail[0].href;
  const parents = listPage ? [] : trail;
  const last = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const currentLabel = listPage
    ? current?.trim() || crumbLabel(resolved, trail[0].labelKey)
    : current?.trim() || crumbLabel(resolved, last);

  return (
    <nav className="page-crumb" aria-label={t(resolved, "common.breadcrumb")}>
      <ol>
        {parents.map((crumb, index) => (
          <li key={`${crumb.href ?? crumb.labelKey}-${index}`}>
            {crumb.href ? (
              <Link href={crumb.href} className="page-crumb-link">
                {crumbLabel(resolved, crumb.labelKey)}
              </Link>
            ) : (
              <span className="page-crumb-muted">{crumbLabel(resolved, crumb.labelKey)}</span>
            )}
            <span className="page-crumb-sep" aria-hidden>
              /
            </span>
          </li>
        ))}
        <li className="page-crumb-current" aria-current="page">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
}
