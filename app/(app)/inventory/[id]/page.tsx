import {
  approveStampReturnAction,
  createStampReturnAction,
} from "@/lib/actions/stamps";
import { getStamp } from "@/lib/api/stamps";
import { listFacilities } from "@/lib/api/facilities";
import { StampReturnFields } from "@/components/forms/StampReturnFields";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { canApproveStamps, canManageStamps } from "@/lib/auth/permissions";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { canRequestReturn } from "@/lib/workflow";

export default async function StampDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization, session } = scoped;
  const stamp = await queryRecord((token) => getStamp(token, id));
  if (!stamp.ok) {
    return <PageFailure locale={locale} error={stamp.error} />;
  }
  const facilities = await query((token) => listFacilities(token, organization.id));

  return (
    <div className="space-y-8">
      <PageHeader
        title={stamp.data.uid ?? t(locale, "inventory.stampUid")}
        status={stamp.data.status}
        locale={locale}
        meta={
          <>
            <span className="font-mono">{stamp.data.id}</span>
            <span>{t(locale, "common.created")} {formatDate(stamp.data.createdAt, locale)}</span>
          </>
        }
      />
      <StampOpsPanel
        locale={locale}
        stamps={[stamp.data]}
        facilities={facilities.ok ? facilities.data : []}
        canManage={canManageStamps(session.user)}
      />
      {canRequestReturn(stamp.data.status) ? (
        <MutationForm action={createStampReturnAction} locale={locale} className="card max-w-xl space-y-3 p-5">
          <h2 className="font-semibold">{t(locale, "inventory.returnTitle")}</h2>
          <StampReturnFields
            locale={locale}
            stampId={stamp.data.id}
            facilities={facilities.ok ? facilities.data : []}
          />
          <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
        </MutationForm>
      ) : null}
      {stamp.data.status === "RETURN_REQUESTED" && canApproveStamps(session.user) && stamp.data.returnId ? (
        <section className="card max-w-xl p-5">
          <h2 className="mb-3 font-semibold">{t(locale, "common.approveReturn")}</h2>
          <WorkflowForm
            locale={locale}
            action={approveStampReturnAction.bind(null, stamp.data.returnId)}
            label={t(locale, "common.approveReturn")}
            needsReason
          />
        </section>
      ) : null}
    </div>
  );
}
