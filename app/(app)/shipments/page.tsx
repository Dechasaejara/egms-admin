import {
  allocateShipmentAction,
  createShipmentAction,
  createTraceEntityAction,
  dispatchShipmentAction,
  packEntityAction,
  receiveShipmentAction,
  sealEntityAction,
  unpackEntityAction,
} from "@/lib/actions/operations";
import { listOrganizations } from "@/lib/api/organizations";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const organizations = await query((token) => listOrganizations(token));

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.shipmentsTitle")}
        description={t(locale, "ops.shipmentsBody")}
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
        {organizationId ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <MutationForm action={createTraceEntityAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <DropdownField
                locale={locale}
                label={t(locale, "ops.entityType")}
                name="entityType"
                required
                options={["PACKAGE", "CASE", "CARTON", "PALLET"].map((value) => ({ value, label: value }))}
              />
              <Field label={t(locale, "ops.externalId")}>
                <input className="field" name="externalIdentifier" required />
              </Field>
              <Field label={t(locale, "common.facility")}>
                <input className="field font-mono" name="facilityId" />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.createEntity")}</SubmitButton>
            </MutationForm>
            <MutationForm action={packEntityAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.entityId")}>
                <input className="field font-mono" name="entityId" required />
              </Field>
              <Field label={t(locale, "ops.stampIds")}>
                <textarea className="field min-h-20 font-mono" name="stampIds" />
              </Field>
              <Field label={t(locale, "ops.childEntityIds")}>
                <textarea className="field min-h-16 font-mono" name="childEntityIds" />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.pack")}</SubmitButton>
            </MutationForm>
            <MutationForm action={sealEntityAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.entityId")}>
                <input className="field font-mono" name="entityId" required />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.seal")}</SubmitButton>
            </MutationForm>
            <MutationForm action={unpackEntityAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.entityId")}>
                <input className="field font-mono" name="entityId" required />
              </Field>
              <Field label={t(locale, "ops.stampIds")}>
                <textarea className="field min-h-16 font-mono" name="stampIds" />
              </Field>
              <SubmitButton locale={locale} variant="ghost">{t(locale, "ops.unpack")}</SubmitButton>
            </MutationForm>
            <MutationForm action={createShipmentAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "common.facility")}>
                <input className="field font-mono" name="sourceFacilityId" />
              </Field>
              <Field label={t(locale, "common.facility")}>
                <input className="field font-mono" name="destinationFacilityId" />
              </Field>
              <Field label={t(locale, "ops.destinationName")}>
                <input className="field" name="destinationName" />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.createShipment")}</SubmitButton>
            </MutationForm>
            <MutationForm action={allocateShipmentAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.shipmentId")}>
                <input className="field font-mono" name="shipmentId" required />
              </Field>
              <Field label={t(locale, "ops.entityIds")}>
                <textarea className="field min-h-16 font-mono" name="entityIds" required />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.allocateEntities")}</SubmitButton>
            </MutationForm>
            <MutationForm action={dispatchShipmentAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.shipmentId")}>
                <input className="field font-mono" name="shipmentId" required />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.dispatch")}</SubmitButton>
            </MutationForm>
            <MutationForm action={receiveShipmentAction} locale={locale} className="card grid gap-3 p-5">
              <input type="hidden" name="organizationId" value={organizationId} />
              <Field label={t(locale, "ops.shipmentId")}>
                <input className="field font-mono" name="shipmentId" required />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.receive")}</SubmitButton>
            </MutationForm>
          </div>
        ) : null}
      </PageListShell>
    </>
  );
}
