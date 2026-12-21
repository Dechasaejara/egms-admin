import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { createPartnerAction } from "@/lib/actions/operations";
import { EditDistributionPartnerForm } from "@/components/forms/EditDistributionPartnerForm";
import { listDistributionPartners } from "@/lib/api/distribution";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import { BilingualField, BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canCreateDistribution,
  canReadDistribution,
  canUpdateDistribution,
} from "@/lib/auth/permissions";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DistributionPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadDistribution(user)) return <ForbiddenState locale={locale} />;

    const organizationId = await resolveOrganizationScope(params.organizationId);
  const [organizations, regions] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    query((token) => getRegions(token)),
  ]);
  const partners = organizationId
    ? await query((token) => listDistributionPartners(token, organizationId))
    : null;
  if (partners && !partners.ok) return <PageFailure locale={locale} error={partners.error} />;

  const selected = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId)
    : undefined;
  const orgReady = !selected?.status || selected.status === "ACTIVE";
  const canCreate = Boolean(organizationId) && orgReady && canCreateDistribution(user);
  const canUpdate = canUpdateDistribution(user);
  const partnerRows = partners?.ok ? partners.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.distributionTitle")}
        description={t(locale, "ops.distributionBody")}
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
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-distribution-partners"
          viewHref={organizationId ? `/distribution/{id}?organizationId=${organizationId}` : undefined}
          create={
            canCreate
              ? {
                  label: t(locale, "ops.newPartner"),
                  title: t(locale, "ops.newPartner"),
                  description: t(locale, "ops.distributionBody"),
                  form: (
                    <MutationForm action={createPartnerAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
                      <input type="hidden" name="organizationId" value={organizationId} />
                      <Field label={t(locale, "common.code")}>
                        <input className="field font-mono" name="code" required />
                      </Field>
                      <DropdownField
                        locale={locale}
                        label={t(locale, "ops.partnerType")}
                        name="type"
                        required
                        options={[
                          { value: "DISTRIBUTOR", label: "DISTRIBUTOR" },
                          { value: "AGENT", label: "AGENT" },
                        ]}
                      />
                      <div className="sm:col-span-2">
                        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
                      </div>
                      {regions.ok ? (
                        <DropdownField
                          locale={locale}
                          label={t(locale, "nav.regions")}
                          name="regionId"
                          options={regions.data.map((region) => ({
                            value: region.id,
                            label: localizedLabel(locale, region.nameEn, region.nameAm),
                          }))}
                        />
                      ) : null}
                      <Field label={t(locale, "ops.latitude")}>
                        <input className="field" name="latitude" type="number" step="any" />
                      </Field>
                      <Field label={t(locale, "ops.longitude")}>
                        <input className="field" name="longitude" type="number" step="any" />
                      </Field>
                      <Field label={t(locale, "ops.radiusKm")}>
                        <input className="field" name="distributionRadiusKm" type="number" min={0} step="any" />
                      </Field>
                      <SubmitButton locale={locale} className="col-span-full w-full sm:ml-auto sm:w-auto">
                        {t(locale, "ops.newPartner")}
                      </SubmitButton>
                    </MutationForm>
                  ),
                }
              : undefined
          }
          edit={
            canUpdate && organizationId
              ? {
                  title: t(locale, "grid.edit"),
                  description: t(locale, "ops.distributionBody"),
                  forms: Object.fromEntries(
                    partnerRows.map((item) => [
                      item.id,
                      <EditDistributionPartnerForm
                        key={item.id}
                        locale={locale}
                        organizationId={organizationId}
                        partner={item}
                        regions={regions.ok ? regions.data : []}
                      />,
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={partnerRows.map((item) => item.id)}
          mobilePrimaryColumnId="column-1"
          searchValues={partnerRows.map((item) =>
            [item.code, item.nameEn, item.nameAm, item.type, item.status].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "ops.partnerType"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "ops.emptyPartners")}
          rows={partnerRows.map((item) => [
            <span key={`${item.id}-c`} className="font-mono">{item.code}</span>,
            <BilingualName key={`${item.id}-n`} en={item.nameEn} am={item.nameAm} locale={locale} />,
            item.type ?? "—",
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
