import { dotcodeSelfTestAction } from "@/lib/actions/operations";
import { getDotcodeStatus } from "@/lib/api/dotcode";
import {
  DetailField,
  DetailFieldGrid,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import { isDotcodeIssuanceEnabled, dotcodeIssuanceMode } from "@/lib/dotcode-issuance";

function yesNo(locale: Awaited<ReturnType<typeof getLocale>>, value?: boolean) {
  return value ? t(locale, "admin.enabled") : "—";
}

export default async function IssuancePage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const status = await query((token) => getDotcodeStatus(token));
  if (!status.ok) return <PageFailure locale={locale} error={status.error} />;
  const row = status.data;
  const issuanceReady = isDotcodeIssuanceEnabled(row);
  const modeLabel = dotcodeIssuanceMode(row) || "off";

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.issuanceTitle")}
        description={t(locale, "ops.issuanceBody")}
        status={row.mode}
      />
      {!issuanceReady ? (
        <div className="card ui-surface-pad mb-4 ui-alert" role="alert">
          <p>
            {t(locale, "ops.issuanceDisabledHint", {
              mode: modeLabel,
              nodeEnv: row.nodeEnv ?? "—",
            })}
          </p>
        </div>
      ) : null}
      <DetailPanel title={t(locale, "detail.profile")}>
        <DetailFieldGrid>
          <DetailField label={t(locale, "ops.mode")} value={row.mode} />
          <DetailField label={t(locale, "ops.nodeEnv")} value={row.nodeEnv} />
          <DetailField label={t(locale, "ops.labAllowed")} value={yesNo(locale, row.labAllowed)} />
          <DetailField label={t(locale, "ops.hsmReady")} value={yesNo(locale, row.hsmReady)} />
          <DetailField label={t(locale, "ops.keysFromEnv")} value={yesNo(locale, row.keysFromEnv)} />
          <DetailField label={t(locale, "ops.syncGenerateCap")} value={String(row.syncGenerateCap ?? "—")} />
        </DetailFieldGrid>
        <MutationForm action={dotcodeSelfTestAction} locale={locale} className="mt-4">
          <SubmitButton locale={locale}>{t(locale, "ops.selfTest")}</SubmitButton>
        </MutationForm>
      </DetailPanel>
    </>
  );
}
