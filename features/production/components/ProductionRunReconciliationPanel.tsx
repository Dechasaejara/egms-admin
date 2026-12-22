import type { ProductionRunReconciliation } from "@/lib/api/types";
import {
  DetailField,
  DetailFieldGrid,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function ProductionRunReconciliationPanel({
  locale,
  reconciliation,
}: {
  locale: Locale;
  reconciliation: ProductionRunReconciliation;
}) {
  return (
    <DetailPanel
      title={t(locale, "productionRuns.reconciliation")}
      description={t(locale, "productionRuns.reconciliationHint")}
    >
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "productionRuns.plannedQuantity")}
          value={formatQty(reconciliation.plannedQuantity, locale)}
        />
        <DetailField
          label={t(locale, "productionRuns.actualQuantity")}
          value={formatQty(reconciliation.actualQuantity, locale)}
        />
        <DetailField
          label={t(locale, "productionRuns.markedQuantity")}
          value={formatQty(reconciliation.markedQuantity, locale)}
        />
        <DetailField
          label={t(locale, "productionRuns.variance")}
          value={formatQty(reconciliation.productionVariance, locale)}
        />
      </DetailFieldGrid>
    </DetailPanel>
  );
}
