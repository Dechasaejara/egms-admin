import { headers } from "next/headers";
import { NavIcon } from "@/components/layout/NavIcon";
import { PageBreadcrumbClient } from "@/components/ui/PageBreadcrumbClient";
import {
  formatBreadcrumbSegment,
  isBreadcrumbIdSegment,
  pageBreadcrumbTrail,
} from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

function crumbLabel(
  locale: Locale,
  labelKey: string,
  segmentLabels?: Record<string, string>,
) {
  if (segmentLabels?.[labelKey]) return segmentLabels[labelKey];
  if (labelKey.includes(".")) return t(locale, labelKey);
  if (isBreadcrumbIdSegment(labelKey)) return formatBreadcrumbSegment(labelKey);
  return labelKey;
}

export async function PageBreadcrumb({
  locale,
  current,
  segmentLabels,
}: {
  locale?: Locale;
  current?: string;
  segmentLabels?: Record<string, string>;
}) {
  const resolved = locale ?? (await getLocale());
  const pathname = (await headers()).get("x-pathname") ?? "/";
  const trail = pageBreadcrumbTrail(pathname);
  if (!trail.length) return null;

  const listPage = trail.length === 1 && !trail[0].href;
  const parents = listPage ? [] : trail;
  const last = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const currentLabel = listPage
    ? current?.trim() || crumbLabel(resolved, trail[0].labelKey, segmentLabels)
    : current?.trim() || crumbLabel(resolved, last, segmentLabels);

  const items = [
  {
      label: <NavIcon name="overview" />,
      href: "/",
    },
    ...parents.map((crumb) => ({
      label: crumbLabel(resolved, crumb.labelKey, segmentLabels),
      href: crumb.href,
    })),
    { label: currentLabel },
  ];

  return (
    <PageBreadcrumbClient
      ariaLabel={t(resolved, "common.breadcrumb")}
      items={items}
    />
  );
}