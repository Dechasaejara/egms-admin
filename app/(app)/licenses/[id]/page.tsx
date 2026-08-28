import {
  renewLicenseAction,
  revokeLicenseAction,
  suspendLicenseAction,
} from "@/lib/actions/licenses";
import { getLicense } from "@/lib/api/licenses";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { issuedLicenseActions } from "@/lib/workflow";

export default async function LicenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const license = await queryRecord((token) => getLicense(token, id));
  if (!license.ok) {
    return <PageFailure locale={locale} error={license.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={license.data.licenseNumber ?? t(locale, "common.license")}
        description={license.data.licenseType}
        status={license.data.status}
        locale={locale}
        meta={
          <>
            <span>
              {t(locale, "common.issued")} {formatDate(license.data.issuedAt, locale)}
            </span>
            <span>
              {t(locale, "common.expires")} {formatDate(license.data.expiresAt, locale)}
            </span>
          </>
        }
      />
      <section className="card flex flex-wrap gap-4 p-5">
        {issuedLicenseActions(license.data.status).renew ? (
          <MutationForm locale={locale} action={renewLicenseAction.bind(null, id)}>
            <SubmitButton locale={locale} className="btn btn-ghost">
              {t(locale, "licenses.startRenewal")}
            </SubmitButton>
          </MutationForm>
        ) : null}
        {issuedLicenseActions(license.data.status).suspend ? (
          <WorkflowForm locale={locale} action={suspendLicenseAction.bind(null, id)} label={t(locale, "actions.suspend")} variant="danger" needsReason />
        ) : null}
        {issuedLicenseActions(license.data.status).revoke ? (
          <WorkflowForm locale={locale} action={revokeLicenseAction.bind(null, id)} label={t(locale, "actions.revoke")} variant="danger" needsReason />
        ) : null}
      </section>
    </div>
  );
}
