import {
  approveLicenseAction,
  rejectLicenseAction,
  reviewLicenseAction,
  submitLicenseAction,
  withdrawLicenseAction,
} from "@/lib/actions/licenses";
import { getLicenseApplication } from "@/lib/api/licenses";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { licenseApplicationActions } from "@/lib/workflow";

export default async function LicenseApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const application = await queryRecord((token) =>
    getLicenseApplication(token, id),
  );
  if (!application.ok) {
    return <PageFailure locale={locale} error={application.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t(locale, "licenses.application")} description={application.data.licenseType} status={application.data.status} locale={locale} />
      <section className="card flex flex-wrap gap-4 p-5">
        {licenseApplicationActions(application.data.status).submit ? (
          <WorkflowForm locale={locale} action={submitLicenseAction.bind(null, id)} label={t(locale, "actions.submit")} variant="ghost" />
        ) : null}
        {licenseApplicationActions(application.data.status).review ? (
          <WorkflowForm locale={locale} action={reviewLicenseAction.bind(null, id)} label={t(locale, "actions.review")} needsReason />
        ) : null}
        {licenseApplicationActions(application.data.status).approve ? (
          <WorkflowForm locale={locale} action={approveLicenseAction.bind(null, id)} label={t(locale, "actions.approveIssue")} needsReason />
        ) : null}
        {licenseApplicationActions(application.data.status).reject ? (
          <WorkflowForm locale={locale} action={rejectLicenseAction.bind(null, id)} label={t(locale, "actions.reject")} variant="danger" needsReason />
        ) : null}
        {licenseApplicationActions(application.data.status).withdraw ? (
          <WorkflowForm locale={locale} action={withdrawLicenseAction.bind(null, id)} label={t(locale, "actions.withdraw")} variant="ghost" needsReason />
        ) : null}
      </section>
    </div>
  );
}
