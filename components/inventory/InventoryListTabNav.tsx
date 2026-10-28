import { PageListTabNav } from "@/components/ui/PageListTabNav";
import { t, type Locale } from "@/lib/i18n";

export type InventoryListView = "stamps" | "returns";

export function inventoryListHref(view: InventoryListView, organizationId?: string) {
  const params = new URLSearchParams();
  if (organizationId) params.set("organizationId", organizationId);
  if (view === "returns") params.set("view", "returns");
  const query = params.toString();
  return query ? `/inventory?${query}` : "/inventory";
}

export function parseInventoryListView(value: string | undefined): InventoryListView {
  return value === "returns" ? "returns" : "stamps";
}

export function InventoryListTabNav({
  locale,
  view,
  organizationId,
  stampCount,
  returnCount,
}: {
  locale: Locale;
  view: InventoryListView;
  organizationId?: string;
  stampCount: number;
  returnCount: number;
}) {
  const tabs = [
    {
      id: "stamps",
      label: t(locale, "inventory.stamps"),
      count: stampCount,
      href: inventoryListHref("stamps", organizationId),
    },
    {
      id: "returns",
      label: t(locale, "inventory.returns"),
      count: returnCount,
      href: inventoryListHref("returns", organizationId),
    },
  ];

  return (
    <PageListTabNav
      activeId={view}
      tabs={tabs}
      ariaLabel={t(locale, "inventory.listTabs")}
    />
  );
}
