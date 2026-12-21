import { updateSuspiciousReportAction } from "@/lib/actions/compliance";
import { getSuspiciousReport } from "@/lib/api/compliance";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { SUSPICIOUS_REPORT_STATUSES } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function SuspiciousReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadCompliance(user)) {
    return <ForbiddenState locale={locale} />;
  }

    const report = await queryRecord((token) => getSuspiciousReport(token, id));
  if (!report.ok) {
    return <PageFailure locale={locale} error={report.error} />;
  }

  const item = report.data;
  const canInspect = canInspectCompliance(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.publicReference ?? t(locale, "verification.reports")}
        status={item.status}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={item.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "verification.publicReference")}
                  value={item.publicReference}
                  mono
                />
                <DetailField
                  label={t(locale, "verification.identifier")}
                  value={item.identifier}
                  mono
                />
                <DetailField label={t(locale, "common.reason")} value={item.reason} />
                <DetailField label={t(locale, "common.description")} value={item.description} />
                <DetailField label={t(locale, "common.created")} value={formatDate(item.createdAt, locale)} />
              </DetailFieldGrid>
            </DetailPanel>

            {canInspect ? (
              <DetailPanel title={t(locale, "verification.updateStatus")}>
                <MutationForm
                  action={updateSuspiciousReportAction.bind(null, id)}
                  locale={locale}
                  className="page-form-grid max-w-xl"
                  successMessage={t(locale, "verification.reportComplete")}
                >
                  <DropdownField
                    label={t(locale, "common.status")}
                    locale={locale}
                    name="status"
                    required
                    defaultValue={item.status}
                    options={SUSPICIOUS_REPORT_STATUSES.map((status) => ({
                      value: status,
                      label: t(locale, `status.${status}`),
                    }))}
                  />
                  <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
                    {t(locale, "common.update")}
                  </SubmitButton>
                </MutationForm>
              </DetailPanel>
            ) : null}
          </>
        }
      />
    </>
  );
}
