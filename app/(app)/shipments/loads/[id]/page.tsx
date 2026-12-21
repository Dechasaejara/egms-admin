import { notFound } from "next/navigation";
import {
  allocateShipmentAction,
  dispatchShipmentAction,
  receiveShipmentAction,
} from "@/lib/actions/operations";
import { getShipment } from "@/lib/api/trace";
import { Field } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadTrace, canUpdateTrace } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ShipmentLoadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadTrace(user)) return <ForbiddenState locale={locale} />;

    const queryParams = await searchParams;
  const organizationId =
    (await resolveOrganizationScope(queryParams.organizationId)) || user.organizationId;
  if (!organizationId) notFound();

  const record = await queryRecord((token) => getShipment(token, organizationId, id));
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
  const row = record.data;
  const canUpdate = canUpdateTrace(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.reference ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.shipmentsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.source")} value={row.sourceFacilityId} mono />
              <DetailField label={t(locale, "ops.destination")} value={row.destinationFacilityId} mono />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.allocateEntities")}>
            {canUpdate ? (
              <>
                <MutationForm action={allocateShipmentAction} locale={locale} refreshOnSettle className="grid gap-4">
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="shipmentId" value={row.id} />
                  <Field label={t(locale, "ops.entityIds")}>
                    <textarea className="field min-h-16 font-mono" name="entityIds" required autoComplete="off" />
                  </Field>
                  <SubmitButton locale={locale}>{t(locale, "ops.allocateEntities")}</SubmitButton>
                </MutationForm>
                <MutationForm action={dispatchShipmentAction} locale={locale} refreshOnSettle>
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="shipmentId" value={row.id} />
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.dispatch")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={receiveShipmentAction} locale={locale} refreshOnSettle>
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="shipmentId" value={row.id} />
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.receive")}
                  </SubmitButton>
                </MutationForm>
              </>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
