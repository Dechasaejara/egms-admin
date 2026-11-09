import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListPagePanel, PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate, formatQty } from "@/lib/format";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { listStampBatchesPageScoped } from "@/lib/platform-lists";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
import { query } from "@/lib/query";
import { stampBatchListHref } from "@/lib/stamp-order";
import { stampOrderPath } from "@/lib/stamp-nav";
import { remainingIssueQty } from "@/lib/workflow";

export default async function StampBatchesPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
    status?: string;
  }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const pagination = parseListPagination(params);
  const status = params.status?.trim() || undefined;
  const { user, token } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/batches",
    params,
  );
  const organizationParam = stampListOrganizationParam(
    params.organizationId,
    organizationId,
  );

  if (!organizationId) {
    const organizations = await query((t) => listOrganizationsForScopePicker(t));
    return (
      <>
        <PageHeader
          locale={locale}
          title={t(locale, "uid.batchesTitle")}
          description={t(locale, "uid.batchesBody")}
          actions={
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value=""
                alsoClear={["page", "status"]}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          }
        />
        <PageListShell locale={locale}>
          <PageEmptyState>{t(locale, "common.selectOrganization")}</PageEmptyState>
        </PageListShell>
      </>
    );
  }

  const [batchesPage, organizations] = await Promise.all([
    query((sessionToken) =>
      listStampBatchesPageScoped(sessionToken, organizationId, {
        status: status ?? "APPROVED",
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    query((sessionToken) => listOrganizationsForScopePicker(sessionToken)),
  ]);
  if (!batchesPage.ok) {
    return <PageFailure locale={locale} error={batchesPage.error} />;
  }

  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const canGenerate = canCreateUid(user);
  const rows = batchesPage.data.data;
  const serverPagination = toServerPagination(
    batchesPage.data.pageInfo,
    pagination.pageSize,
  );
  const totals = rows.reduce(
    (sum, batch) => {
      sum.quantity += batch.quantity ?? 0;
      sum.issued += batch.issuedQuantity ?? 0;
      sum.remaining += remainingIssueQty(batch);
      return sum;
    },
    { quantity: 0, issued: 0, remaining: 0 },
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.batchesTitle")}
        description={t(locale, "uid.batchesBody")}
        meta={
          serverPagination ? (
            <span>{t(locale, "grid.recordCount", { count: serverPagination.totalItems })}</span>
          ) : null
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              alsoClear={["page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />

      <PageListShell locale={locale}>
        <>
            <PageStatGrid>
              <PageStat
                label={t(locale, "common.batch")}
                value={formatQty(serverPagination?.totalItems ?? rows.length, locale)}
              />
              <PageStat label={t(locale, "common.quantity")} value={formatQty(totals.quantity, locale)} />
              <PageStat label={t(locale, "common.issuedQty")} value={formatQty(totals.issued, locale)} />
              <PageStat label={t(locale, "common.remaining")} value={formatQty(totals.remaining, locale)} />
            </PageStatGrid>
            {canGenerate ? (
              <p className="list-page-note">{t(locale, "uid.batchesGenerateHint")}</p>
            ) : null}
            <ListPagePanel>
              <DataGrid
                locale={locale}
                features={{ ...LIST_GRID_FEATURES, edit: false, search: false, filters: false }}
                serverPagination={serverPagination}
                initialPageSize={pagination.pageSize}
                exportFilename="egms-stamp-batches"
                caption={t(locale, "nav.issueUids")}
                rowIds={rows.map((batch) => batch.id)}
                viewHref="/stamps/batches/{id}"
                searchValues={rows.map((batch) => {
                  const row = batch as IssuableStampBatch;
                  const org = row.organizationId ? orgById.get(row.organizationId) : undefined;
                  return [
                    batch.batchNumber,
                    batch.id,
                    row.orderNumber,
                    row.stampOrderId,
                    batch.status,
                    row.organizationId,
                    org?.legalNameEn,
                    org?.legalNameAm,
                    row.productNameEn,
                    row.productNameAm,
                    row.markingNameEn,
                    row.markingNameAm,
                    batch.createdAt,
                    batch.expiresAt,
                  ]
                    .filter(Boolean)
                    .join(" ");
                })}
                sortValues={rows.map((batch) => {
                  const row = batch as IssuableStampBatch;
                  const org = row.organizationId ? orgById.get(row.organizationId) : undefined;
                  return {
                    batch: batch.batchNumber ?? batch.id,
                    order: row.orderNumber ?? row.stampOrderId ?? "",
                    organization: org?.legalNameEn ?? row.organizationId ?? "",
                    product: row.productNameEn ?? row.productId ?? "",
                    marking: row.markingNameEn ?? row.markingTypeId ?? "",
                    quantity: batch.quantity ?? 0,
                    issued: batch.issuedQuantity ?? 0,
                    remaining: remainingIssueQty(batch),
                    created: batch.createdAt ?? "",
                    expires: batch.expiresAt ?? "",
                    status: batch.status ?? "",
                  };
                })}
                columns={[
                  { id: "batch", label: t(locale, "common.batch") },
                  { id: "order", label: t(locale, "stamps.order") },
                  { id: "organization", label: t(locale, "common.organization"), filterable: true },
                  { id: "product", label: t(locale, "common.product"), filterable: true },
                  { id: "marking", label: t(locale, "common.markingType"), filterable: true },
                  { id: "quantity", label: t(locale, "common.quantity"), align: "right" },
                  { id: "issued", label: t(locale, "common.issuedQty"), align: "right" },
                  { id: "remaining", label: t(locale, "common.remaining"), align: "right" },
                  { id: "created", label: t(locale, "common.created") },
                  { id: "expires", label: t(locale, "common.expires") },
                  { id: "status", label: t(locale, "common.status"), filterable: true },
                ]}
                empty={t(locale, "uid.batchesEmpty")}
                rows={rows.map((batch) => {
                  const row = batch as IssuableStampBatch;
                  const remaining = remainingIssueQty(batch);
                  const org = row.organizationId ? orgById.get(row.organizationId) : undefined;
                  return [
                    batch.stampOrderId ? (
                      <Link
                        key={`${batch.id}-b`}
                        href={stampBatchListHref(batch)}
                        className="page-crumb-link font-mono font-medium"
                      >
                        {batch.batchNumber ?? batch.id.slice(0, 8)}
                      </Link>
                    ) : (
                      <span key={`${batch.id}-b`} className="font-mono font-medium">
                        {batch.batchNumber ?? batch.id.slice(0, 8)}
                      </span>
                    ),
                    batch.stampOrderId ? (
                      <Link key={`${batch.id}-o`} href={stampOrderPath(batch.stampOrderId)} className="ui-link">
                        {row.orderNumber ?? batch.stampOrderId.slice(0, 8)}
                      </Link>
                    ) : (
                      "—"
                    ),
                    org ? (
                      <BilingualName
                        key={`${batch.id}-org`}
                        en={org.legalNameEn}
                        am={org.legalNameAm}
                        locale={locale}
                      />
                    ) : (
                      row.organizationId?.slice(0, 8) ?? "—"
                    ),
                    row.productNameEn || row.productNameAm ? (
                      <BilingualName
                        key={`${batch.id}-product`}
                        en={row.productNameEn ?? row.productId}
                        am={row.productNameAm}
                        locale={locale}
                      />
                    ) : (
                      row.productId?.slice(0, 8) ?? "—"
                    ),
                    row.markingNameEn || row.markingNameAm ? (
                      <BilingualName
                        key={`${batch.id}-marking`}
                        en={row.markingNameEn ?? row.markingTypeId}
                        am={row.markingNameAm}
                        locale={locale}
                      />
                    ) : (
                      row.markingTypeId?.slice(0, 8) ?? "—"
                    ),
                    formatQty(batch.quantity, locale),
                    formatQty(batch.issuedQuantity, locale),
                    formatQty(remaining, locale),
                    formatDate(batch.createdAt, locale),
                    formatDate(batch.expiresAt, locale),
                    <StatusBadge key={`${batch.id}-s`} status={batch.status} locale={locale} />,
                  ];
                })}
              />
            </ListPagePanel>
        </>
      </PageListShell>
    </>
  );
}
