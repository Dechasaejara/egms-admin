import { createStampOrderAction } from "@/lib/actions/stamps";
import { listFacilities } from "@/lib/api/facilities";
import { listProducts } from "@/lib/api/products";
import { getMarkingTypes } from "@/lib/api/reference";
import { StampOrderItemsForm } from "@/components/forms/StampOrderItemsForm";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canOrderStamps } from "@/lib/auth/permissions";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function NewStampOrderPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization, session } = scoped;
  const [facilities, products, markingTypes] = await Promise.all([
    query((token) => listFacilities(token, organization.id)),
    query((token) => listProducts(token, organization.id)),
    query((token) => getMarkingTypes(token)),
  ]);
  if (!facilities.ok) {
    return <PageFailure locale={locale} error={facilities.error} />;
  }
  if (!products.ok) {
    return <PageFailure locale={locale} error={products.error} />;
  }
  if (!markingTypes.ok) {
    return <PageFailure locale={locale} error={markingTypes.error} />;
  }

  const activeFacilities = facilities.data.filter(
    (item) => (item.status ?? "ACTIVE").toUpperCase() === "ACTIVE",
  );
  const activeProducts = products.data.filter(
    (item) => (item.status ?? "ACTIVE").toUpperCase() === "ACTIVE",
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={t(locale, "stamps.newOrder")}
        description={t(locale, "stamps.prerequisites")}
      />
      {canOrderStamps(session.user) ? (
        <MutationForm action={createStampOrderAction} locale={locale} className="card space-y-4 p-5 sm:p-6">
          <Field label={t(locale, "common.facility")}>
            <select className="field" name="facilityId" required>
              <option value="">{t(locale, "common.selectFacility")}</option>
              {activeFacilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {geoLabel(facility, locale)}
                </option>
              ))}
            </select>
          </Field>
          <StampOrderItemsForm
            locale={locale}
            products={activeProducts}
            markingTypes={markingTypes.data}
          />
          <Field label={t(locale, "common.requestedDelivery")}>
            <input className="field" name="requestedDeliveryDate" type="date" />
          </Field>
          <Field label={t(locale, "common.notes")}>
            <textarea className="field" name="notes" />
          </Field>
          <SubmitButton locale={locale}>{t(locale, "stamps.newOrder")}</SubmitButton>
        </MutationForm>
      ) : (
        <p className="text-sm text-ink-soft">{t(locale, "error.notFoundBody")}</p>
      )}
    </div>
  );
}
