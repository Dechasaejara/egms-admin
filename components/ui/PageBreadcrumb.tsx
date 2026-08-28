import { headers } from "next/headers";
import Link from "next/link";
import { parentBreadcrumbs } from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export async function PageBreadcrumb({
  locale,
  current,
}: {
  locale?: Locale;
  current?: string;
}) {
  const resolved = locale ?? (await getLocale());
  const pathname = (await headers()).get("x-pathname") ?? "/";
  const parents = parentBreadcrumbs(pathname);
  if (!parents.length) return null;

  const last = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const currentLabel = current?.trim() || t(resolved, last);

  return (
    <nav className="page-crumb" aria-label={t(resolved, "common.breadcrumb")}>
      <ol>
        {parents.map((crumb) => (
          <li key={`${crumb.href ?? crumb.labelKey}`}>
            {crumb.href ? (
              <Link href={crumb.href} className="page-crumb-link">
                {t(resolved, crumb.labelKey)}
              </Link>
            ) : (
              <span className="page-crumb-current">{t(resolved, crumb.labelKey)}</span>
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
