import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { createBoardProductionLineAction } from "@/lib/actions/production-lines";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProductionLineOperations } from "@/lib/api/production-operations";
import { MaintenanceNote } from "@/components/platform/MaintenanceNote";
import { resolveMaintenanceTag } from "@/lib/maintenance-tag";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateProductionLine, canReadProductionBoard } from "@/lib/auth/permissions";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate, localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OperationsBoardPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadProductionBoard(user)) return <ForbiddenState locale={locale} />;

  const organizationId = await resolveOrganizationScope(params.organizationId);
  const [organizations, facilities] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    organizationId ? query((token) => listFacilities(token, organizationId)) : Promise.resolve(null),
  ]);
  const board = organizationId
    ? await query((token) => listProductionLineOperations(token, organizationId))
    : null;
  if (board && !board.ok) return <PageFailure locale={locale} error={board.error} />;

  const activeFacilities = (facilities?.ok ? facilities.data : []).filter(
    (facility) => !facility.status || facility.status === "ACTIVE",
  );
  const rows = board?.ok ? board.data : [];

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
              value={organizationId ?? ""}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        {organizationId ? (
          <p className="list-page-note">
            {t(locale, "ops.operationsFactoryHint")}{" "}
            <Link href="/devices" className="ui-link">
              {t(locale, "ops.factoryMonitorLink")}
            </Link>
            .
          </p>
        ) : null}
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-line-operations"
          viewHref="/operations/{id}"
          create={
            organizationId && canCreateProductionLine(user) && activeFacilities.length
              ? {
                  label: t(locale, "productionLines.add"),
                  title: t(locale, "productionLines.add"),
                  description: t(locale, "productionLines.gridHint"),
                  form: (
                    <MutationForm
                      action={createBoardProductionLineAction}
                      locale={locale}
                      className="grid gap-4 sm:grid-cols-2"
                    >
                      <input type="hidden" name="_modal" value="1" />
                      <div className="sm:col-span-2">
                        <DropdownField
                          locale={locale}
                          label={t(locale, "common.facility")}
                          name="facilityId"
                          required
                          options={activeFacilities.map((facility) => ({
                            value: facility.id,
                            label: localizedLabel(locale, facility.nameEn, facility.nameAm),
                          }))}
                        />
                      </div>
                      <Field label={t(locale, "productionLines.lineCode")}>
                        <input className="field font-mono" name="lineCode" pattern="[A-Za-z0-9_-]+" required />
                      </Field>
                      <Field label={t(locale, "common.name")}>
                        <input className="field" name="name" required />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field label={t(locale, "common.description")}>
                          <textarea className="field min-h-24" name="description" />
                        </Field>
                      </div>
                      <SubmitButton locale={locale} className="col-span-full w-full sm:ml-auto sm:w-auto">
                        {t(locale, "productionLines.add")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          rowIds={rows.map((item, index) => item.productionLineId ?? item.id ?? `row-${index}`)}
          searchValues={rows.map((item) =>
            [item.nameEn, item.nameAm, item.facility?.nameEn, item.operationalStatus]
              .filter(Boolean)
              .join(" "),
          )}
          columns={[
            t(locale, "common.name"),
            t(locale, "common.facility"),
            t(locale, "ops.operationalStatus"),
            t(locale, "ops.heartbeatState"),
            t(locale, "ops.maintenanceTag"),
            t(locale, "ops.remainingPrintable"),
            t(locale, "ops.lastSeen"),
          ]}
          empty={t(locale, "ops.emptyOperations")}
          rows={rows.map((item) => {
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
              <MaintenanceNote key={`${lineId}-c`} locale={locale} tag={resolveMaintenanceTag(item)} />,
              String(item.remainingPrintable ?? "—"),
              formatDate(item.lastHeartbeatAt, locale),
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
