import { getUidPolicy } from "@/lib/api/uid";
import { UidPreviewForm } from "@/components/forms/UidPreviewForm";
import { UidGeneratePanel } from "@/components/uid/UidGeneratePanel";
import { UidPolicyActions } from "@/components/uid/UidPolicyActions";
import { UidWorkflowRail } from "@/components/uid/UidWorkflowRail";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canApproveUid, canCreateUid } from "@/lib/auth/permissions";
import { requireSession, resolveOrganization } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { uidWorkflowIndex } from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

export default async function UidPolicyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { organization } = await resolveOrganization();
  const { id } = await params;
  const policy = await queryRecord((token) => getUidPolicy(token, id));
  if (!policy.ok) {
    return <PageFailure locale={locale} error={policy.error} />;
  }
  const status = normalizeStatus(policy.data.status);

  return (
    <div className="space-y-8">
      <PageHeader
        locale={locale}
        titleEn={policy.data.nameEn}
        titleAm={policy.data.nameAm}
        status={policy.data.status}
        meta={
          <span className="font-mono">
            {policy.data.code}
            {policy.data.template ? ` · ${policy.data.template}` : ""}
          </span>
        }
      />
      <UidWorkflowRail locale={locale} current={uidWorkflowIndex(policy.data)} />
      <section className="card card-ledger p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "uid.components")}</h2>
        <ol className="space-y-2 text-sm">
          {(policy.data.components ?? []).map((component) => (
            <li
              key={`${component.position}-${component.type}`}
              className="flex justify-between gap-3 border-b border-hairline py-2"
            >
              <span className="font-mono text-ink-soft">{component.position}</span>
              <span className="flex-1">{component.type}</span>
              <span className="font-mono text-muted">
                {component.literalValue ??
                  component.sequenceKey ??
                  component.dateFormat ??
                  ""}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="card p-5">
        <UidPolicyActions
          locale={locale}
          policyId={id}
          status={policy.data.status}
          canCreate={canCreateUid(user)}
          canApprove={canApproveUid(user)}
        />
      </section>
      {status === "DRAFT" || status === "VALIDATED" || status === "" ? (
        <UidPreviewForm policyId={id} locale={locale} />
      ) : null}
      {status === "ACTIVE" ? (
        <UidGeneratePanel
          locale={locale}
          organizationId={organization?.id}
          policyId={id}
        />
      ) : null}
    </div>
  );
}
