import Link from "next/link";
import { listProductionLineOperations } from "@/lib/api/production-operations";
import { listOrganizations } from "@/lib/api/organizations";
import { ChangeoverNote } from "@/components/platform/ChangeoverNote";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function OperationsBoardPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const organizations = await query((token) => listOrganizations(token));
  const board = organizationId
    ? await query((token) => listProductionLineOperations(token, organizationId))
    : null;
  if (board && !board.ok) return <PageFailure locale={locale} error={board.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.operationsTitle")}
        description={t(locale, "ops.operationsBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        {board?.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            rowIds={board.data.map((item, index) => item.productionLineId ?? item.id ?? `row-${index}`)}
            columns={[
              t(locale, "common.name"),
              t(locale, "common.facility"),
              t(locale, "ops.operationalStatus"),
              t(locale, "ops.heartbeatState"),
              t(locale, "ops.changeoverTag"),
              t(locale, "ops.remainingPrintable"),
              t(locale, "ops.lastSeen"),
            ]}
            empty={t(locale, "ops.emptyOperations")}
            rows={board.data.map((item) => {
              const lineId = item.productionLineId ?? item.id;
              return [
                lineId ? (
                  <Link key={`${lineId}-n`} href={`/operations/${lineId}`} className="ui-link">
                    <BilingualName en={item.nameEn ?? lineId.slice(0, 8)} am={item.nameAm} locale={locale} />
                  </Link>
                ) : (
                  "—"
                ),
                item.facility?.nameEn ? (
                  <BilingualName
                    key={`${lineId}-f`}
                    en={item.facility.nameEn}
                    am={item.facility.nameAm}
                    locale={locale}
                  />
                ) : (
                  "—"
                ),
                <StatusBadge key={`${lineId}-s`} status={item.operationalStatus} locale={locale} />,
                heartbeatIsFresh(item.lastHeartbeatAt)
                  ? t(locale, "ops.heartbeatFresh")
                  : t(locale, "ops.heartbeatStale"),
                <ChangeoverNote key={`${lineId}-c`} locale={locale} tag={item.changeoverTag} />,
                String(item.remainingPrintable ?? "—"),
                formatDate(item.lastHeartbeatAt, locale),
              ];
            })}
          />
        ) : null}
      </PageListShell>
    </>
  );
}
