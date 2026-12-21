import { PageListTabNav } from "@/components/ui/PageListTabNav";
import { edgeListHref } from "@/features/edge/list-query";
import type { EdgeListTabValue } from "@/features/edge/schemas";
import { t, type Locale } from "@/lib/i18n";

export function EdgeListTabNav({
  locale,
  tab,
  organizationId,
}: {
  locale: Locale;
  tab: EdgeListTabValue;
  organizationId?: string;
}) {
  return (
    <PageListTabNav
      activeId={tab}
      ariaLabel={t(locale, "ops.edgeTitle")}
      tabs={[
        {
          id: "gateways",
          label: t(locale, "ops.gateways"),
          href: edgeListHref({ organizationId, tab: "gateways" }),
          panelId: "edge-panel-gateways",
        },
        {
          id: "devices",
          label: t(locale, "ops.fleetDevices"),
          href: edgeListHref({ organizationId, tab: "devices" }),
          panelId: "edge-panel-devices",
        },
      ]}
    />
  );
}
