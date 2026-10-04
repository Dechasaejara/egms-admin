import { DataGrid } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Stamp } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";

export function GeneratedStampsGrid({
  locale,
  stamps,
}: {
  locale: Locale;
  stamps: Stamp[];
}) {
  return (
    <DataGrid
      locale={locale}
      features={{ ...NESTED_GRID_FEATURES, edit: true }}
      exportFilename="egms-generated-stamps"
      viewHref="/inventory/{id}"
      editHref="/inventory/{id}"
      columns={[t(locale, "common.uid"), t(locale, "common.status")]}
      rowIds={stamps.map((stamp) => stamp.id)}
      rows={stamps.map((stamp) => [
        <span key={`${stamp.id}-uid`} className="font-mono">
          {stamp.uid?.trim() ? stamp.uid : t(locale, "stamps.uidHidden")}
        </span>,
        <StatusBadge key={`${stamp.id}-status`} status={stamp.status} locale={locale} />,
      ])}
      searchValues={stamps.map((stamp) =>
        [stamp.uid, stamp.id, stamp.status].filter(Boolean).join(" "),
      )}
      sortValues={stamps.map((stamp) => ({
        uid: stamp.uid ?? stamp.id,
        status: stamp.status,
      }))}
      empty={t(locale, "inventory.empty")}
    />
  );
}
