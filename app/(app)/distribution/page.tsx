import {
  createPartnerAction,
  setPartnerStatusAction,
} from "@/lib/actions/operations";
import { listDistributionPartners } from "@/lib/api/distribution";
import { listOrganizations } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { isOrganizationUser, isPlatformAdmin } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function DistributionPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const canCreate = isPlatformAdmin(user) || isOrganizationUser(user);
  const { organizationId } = await searchParams;
  const [organizations, regions] = await Promise.all([
    query((token) => listOrganizations(token)),
    query((token) => getRegions(token)),
  ]);
  const partners = organizationId
    ? await query((token) => listDistributionPartners(token, organizationId))
    : null;
  if (partners && !partners.ok) return <PageFailure locale={locale} error={partners.error} />;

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
              value={organizationId}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        {!organizationId ? <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p> : null}
        {organizationId && canCreate ? (
          <MutationForm action={createPartnerAction} locale={locale} className="card grid gap-4 p-5 sm:grid-cols-2">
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
            <Field label={t(locale, "common.nameEn")}>
              <input className="field" name="nameEn" required />
            </Field>
            <Field label={t(locale, "common.nameAm")}>
              <input className="field" name="nameAm" required />
            </Field>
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
            <div className="sm:col-span-2">
              <SubmitButton locale={locale}>{t(locale, "ops.newPartner")}</SubmitButton>
            </div>
          </MutationForm>
        ) : null}
        {partners?.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            rowIds={partners.data.map((item) => item.id)}
            columns={[
              t(locale, "common.code"),
              t(locale, "common.name"),
              t(locale, "ops.partnerType"),
              t(locale, "common.status"),
              t(locale, "common.actions"),
            ]}
            empty={t(locale, "ops.emptyPartners")}
            rows={partners.data.map((item) => [
              <span key={`${item.id}-c`} className="font-mono">{item.code}</span>,
              <BilingualName key={`${item.id}-n`} en={item.nameEn} am={item.nameAm} locale={locale} />,
              item.type ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              <div key={`${item.id}-a`} className="flex flex-wrap gap-2">
                {canCreate
                  ? ["ACTIVE", "SUSPENDED", "ARCHIVED"].map((status) => (
                      <MutationForm
                        key={status}
                        action={setPartnerStatusAction.bind(null, organizationId!, item.id, status)}
                        locale={locale}
                      >
                        <SubmitButton locale={locale} variant="ghost">
                          {t(locale, `status.${status}`)}
                        </SubmitButton>
                      </MutationForm>
                    ))
                  : "—"}
              </div>,
            ])}
          />
        ) : null}
      </PageListShell>
    </>
  );
}
