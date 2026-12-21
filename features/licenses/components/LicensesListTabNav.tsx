import { PageListTabNav } from "@/components/ui/PageListTabNav";
import type { LicensesListViewValue } from "@/features/licenses/schemas";
import { t, type Locale } from "@/lib/i18n";

export type LicensesListView = LicensesListViewValue;

export function licensesListHref(
  view: LicensesListView,
  organizationId?: string,
) {
  const params = new URLSearchParams();
  if (organizationId) params.set("organizationId", organizationId);
  if (view === "issued") params.set("view", "issued");
  const query = params.toString();
  return query ? `/licenses?${query}` : "/licenses";
}

export { parseLicensesListView } from "@/features/licenses/licenses-list-query";

export function LicensesListTabNav({
  locale,
  view,
  organizationId,
  applicationCount,
  issuedCount,
}: {
  locale: Locale;
  view: LicensesListView;
  organizationId?: string;
  applicationCount: number;
  issuedCount: number;
}) {
  const tabs = [
    {
      id: "applications",
      label: t(locale, "licenses.applications"),
      count: applicationCount,
      href: licensesListHref("applications", organizationId),
      panelId: "licenses-panel-applications",
    },
    {
      id: "issued",
      label: t(locale, "licenses.issued"),
      count: issuedCount,
      href: licensesListHref("issued", organizationId),
      panelId: "licenses-panel-issued",
    },
  ];

  return (
    <PageListTabNav
      activeId={view}
      tabs={tabs}
      ariaLabel={t(locale, "licenses.listTabs")}
    />
  );
}
