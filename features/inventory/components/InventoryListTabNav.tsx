import { PageListTabNav } from "@/components/ui/PageListTabNav";
import { t, type Locale } from "@/lib/i18n";

export type InventoryListView = "stamps" | "returns";

export type InventoryListHrefOptions = {
  organizationId?: string;
  batchId?: string;
};

function resolveInventoryListOptions(
  organizationIdOrOptions?: string | InventoryListHrefOptions,
): InventoryListHrefOptions | undefined {
  if (!organizationIdOrOptions) return undefined;
  if (typeof organizationIdOrOptions === "string") {
    return { organizationId: organizationIdOrOptions };
  }
  return organizationIdOrOptions;
}

export function inventoryListHref(
  view: InventoryListView,
  organizationIdOrOptions?: string | InventoryListHrefOptions,
) {
  const options = resolveInventoryListOptions(organizationIdOrOptions);
  const params = new URLSearchParams();
  if (options?.organizationId) params.set("organizationId", options.organizationId);
  if (options?.batchId) params.set("batchId", options.batchId);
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
  batchId,
  stampCount,
  returnCount,
}: {
  locale: Locale;
  view: InventoryListView;
  organizationId?: string;
  batchId?: string;
  /** Omitted on the inactive tab to avoid an extra list fetch per navigation. */
  stampCount?: number;
  returnCount?: number;
}) {
  const scope = { organizationId, batchId };
  const tabs = [
    {
      id: "stamps",
      label: t(locale, "inventory.stamps"),
      count: stampCount,
      href: inventoryListHref("stamps", scope),
      panelId: "inventory-panel-stamps",
    },
    {
      id: "returns",
      label: t(locale, "inventory.returns"),
      count: returnCount,
      href: inventoryListHref("returns", scope),
      panelId: "inventory-panel-returns",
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
