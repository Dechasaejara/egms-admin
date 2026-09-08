import { getVerificationRiskConfig } from "@/lib/api/verification-admin";
import { VerificationRiskConfigForm } from "@/components/forms/VerificationRiskConfigForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canConfigureVerification } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

export default async function VerificationRiskPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canConfigureVerification(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const config = await queryRecord((token) => getVerificationRiskConfig(token));
  if (!config.ok) {
    return <PageFailure locale={locale} error={config.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "verification.riskTitle")}
        description={t(locale, "verification.riskDescription")}
      />
      <DetailPanel title={t(locale, "verification.risk")}>
        <VerificationRiskConfigForm locale={locale} config={config.data} />
      </DetailPanel>
    </>
  );
}
