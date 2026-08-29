import {
  approveStampReturnAction,
  createStampReturnAction,
} from "@/lib/actions/stamps";
import { getStamp } from "@/lib/api/stamps";
import { listFacilities } from "@/lib/api/facilities";
import { StampReturnFields } from "@/components/forms/StampReturnFields";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { canApproveStamps, canManageStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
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
  const { user } = await requireSession();
  const stamp = await queryRecord((token) => getStamp(token, id));
  if (!stamp.ok) {
    return <PageFailure locale={locale} error={stamp.error} />;
  }
  const orgId = stamp.data.organizationId;
  const facilities = orgId
    ? await query((token) => listFacilities(token, orgId))
    : { ok: true as const, data: [] };

  return (
    <>
      <PageHeader
        locale={locale}
        title={stamp.data.uid ?? t(locale, "inventory.stampUid")}
        status={stamp.data.status}
        meta={
          <>
            <span className="font-mono">{stamp.data.id}</span>
            <span>
              {t(locale, "common.created")} {formatDate(stamp.data.createdAt, locale)}
            </span>
          </>
        }
      />
      <StampOpsPanel
        locale={locale}
        stamps={[stamp.data]}
        facilities={facilities.ok ? facilities.data : []}
        canManage={canManageStamps(user)}
      />
      {canRequestReturn(stamp.data.status) && orgId ? (
        <PageSection title={t(locale, "inventory.returnTitle")}>
          <MutationForm action={createStampReturnAction} locale={locale} className="page-form-grid">
            <div className="page-form-grid-span-2">
              <StampReturnFields
                locale={locale}
                stampId={stamp.data.id}
                organizationId={orgId}
                facilities={facilities.ok ? facilities.data : []}
              />
            </div>
            <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
              {t(locale, "common.create")}
            </SubmitButton>
          </MutationForm>
        </PageSection>
      ) : null}
      {stamp.data.status === "RETURN_REQUESTED" && canApproveStamps(user) && stamp.data.returnId ? (
        <PageSection title={t(locale, "common.approveReturn")}>
          <WorkflowForm
            locale={locale}
            action={approveStampReturnAction.bind(null, stamp.data.returnId)}
            label={t(locale, "common.approveReturn")}
            needsReason
          />
        </PageSection>
      ) : null}
    </>
  );
}
