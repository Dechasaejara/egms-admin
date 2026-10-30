import { notFound } from "next/navigation";
import { listIntegrationRequests } from "@/lib/api/edge";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function IntegrationRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const rows = await query((token) => listIntegrationRequests(token));
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;
  const row = rows.data.find((item) => item.id === id);
  if (!row) notFound();

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.operation ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.integrationsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.operation")} value={row.operation} mono />
              <DetailField label={t(locale, "common.created")} value={formatDate(row.createdAt, locale)} />
              <DetailField label={t(locale, "ops.correlation")} value={row.correlationId} mono />
              <DetailField label={t(locale, "ops.systemCode")} value={row.systemCode} />
              <DetailField label={t(locale, "ops.idempotencyKey")} value={row.idempotencyKey} mono />
              <DetailField label={t(locale, "common.message")} value={row.error} />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "common.actions")} />
        }
      />
    </>
  );
}
