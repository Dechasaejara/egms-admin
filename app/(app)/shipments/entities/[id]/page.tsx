import { notFound } from "next/navigation";
import {
  packEntityAction,
  sealEntityAction,
  unpackEntityAction,
} from "@/lib/actions/operations";
import { getTraceEntity } from "@/lib/api/trace";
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
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { queryRecord } from "@/lib/query";

export default async function TraceEntityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadTrace(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const queryParams = await searchParams;
  const organizationId =
    (await resolveOrganizationScope(queryParams.organizationId)) || user.organizationId;
  if (!organizationId) notFound();

  const record = await queryRecord((token) => getTraceEntity(token, organizationId, id));
  if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
  const row = record.data;
  const canUpdate = canUpdateTrace(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.externalIdentifier ?? id.slice(0, 8)}
        status={row.status}
        description={t(locale, "ops.shipmentsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.externalId")} value={row.externalIdentifier} mono />
              <DetailField label={t(locale, "ops.entityType")} value={row.entityType} />
              <DetailField label={t(locale, "common.facility")} value={row.facilityId} mono />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.pack")}>
            {canUpdate ? (
              <>
                <MutationForm action={packEntityAction} locale={locale} refreshOnSettle className="grid gap-4">
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="entityId" value={row.id} />
                  <Field label={t(locale, "ops.stampIds")}>
                    <textarea className="field min-h-16 font-mono" name="stampIds" autoComplete="off" />
                  </Field>
                  <Field label={t(locale, "ops.childEntityIds")}>
                    <textarea className="field min-h-16 font-mono" name="childEntityIds" autoComplete="off" />
                  </Field>
                  <SubmitButton locale={locale}>{t(locale, "ops.pack")}</SubmitButton>
                </MutationForm>
                <MutationForm action={sealEntityAction} locale={locale} refreshOnSettle>
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="entityId" value={row.id} />
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.seal")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={unpackEntityAction} locale={locale} refreshOnSettle className="grid gap-4">
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="entityId" value={row.id} />
                  <Field label={t(locale, "ops.stampIds")}>
                    <input className="field" name="stampIds" autoComplete="off" />
                  </Field>
                  <SubmitButton locale={locale} variant="ghost">
                    {t(locale, "ops.unpack")}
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
