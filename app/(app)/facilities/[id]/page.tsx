import {
  approveFacilityAction,
  closeFacilityAction,
  suspendFacilityAction,
  updateFacilityAction,
} from "@/lib/actions/facilities";
import { getFacility } from "@/lib/api/facilities";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { facilityActions } from "@/lib/workflow";

export default async function FacilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const facility = await queryRecord((token) => getFacility(token, id));
  if (!facility.ok) {
    return <PageFailure locale={locale} error={facility.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={facility.data.nameEn}
        titleAm={facility.data.nameAm}
        status={facility.data.status}
        meta={<span>{titleCase(facility.data.type)}</span>}
      />
      <PageSection>
        <MutationForm
          action={updateFacilityAction.bind(null, id)}
          locale={locale}
          className="page-form-grid"
        >
        <div className="page-form-grid-span-2">
          <BilingualField
            locale={locale}
            enName="nameEn"
            amName="nameAm"
            enDefault={facility.data.nameEn}
            amDefault={facility.data.nameAm}
          />
        </div>
        <div className="page-form-grid-span-2">
          <Field label={t(locale, "common.address")}>
            <input className="field" name="addressLine1" defaultValue={facility.data.addressLine1} />
          </Field>
        </div>
        <SubmitButton locale={locale} className="btn btn-ghost page-form-grid-span-2 w-full sm:w-fit">
          {t(locale, "actions.saveDetails")}
        </SubmitButton>
        </MutationForm>
      </PageSection>
      <PageSection>
        <div className="flex flex-wrap gap-4">
        {facilityActions(facility.data.status).approve ? (
          <WorkflowForm locale={locale} action={approveFacilityAction.bind(null, id)} label={t(locale, "actions.approve")} />
        ) : null}
        {facilityActions(facility.data.status).suspend ? (
          <WorkflowForm locale={locale} action={suspendFacilityAction.bind(null, id)} label={t(locale, "actions.suspend")} variant="danger" needsReason />
        ) : null}
        {facilityActions(facility.data.status).close ? (
          <WorkflowForm locale={locale} action={closeFacilityAction.bind(null, id)} label={t(locale, "actions.close")} variant="danger" needsReason />
        ) : null}
        </div>
      </PageSection>
    </>
  );
}
