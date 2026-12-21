import { dotcodeSelfTestAction } from "@/lib/actions/operations";
import { getDotcodeStatus } from "@/lib/api/dotcode";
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
import { requireAdminPage } from "@/lib/dal";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { isDotcodeIssuanceEnabled, dotcodeIssuanceMode } from "@/lib/dotcode-issuance";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function yesNo(locale: Locale, value?: boolean) {
  return value ? t(locale, "admin.enabled") : "—";
}

export default async function IssuancePage() {
  const { locale } = await loadPageBootstrap();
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
      <DetailLayout
        main={
          <>
          {!issuanceReady ? (
            <p className="ui-alert" role="alert">
              {t(locale, "ops.issuanceDisabledHint", {
                mode: modeLabel,
                nodeEnv: row.nodeEnv ?? "—",
              })}
            </p>
          ) : null}
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "ops.mode")} value={row.mode} />
              <DetailField label={t(locale, "ops.nodeEnv")} value={row.nodeEnv} />
              <DetailField label={t(locale, "ops.labAllowed")} value={yesNo(locale, row.labAllowed)} />
              <DetailField label={t(locale, "ops.hsmReady")} value={yesNo(locale, row.hsmReady)} />
              <DetailField label={t(locale, "ops.keysFromEnv")} value={yesNo(locale, row.keysFromEnv)} />
              <DetailField label={t(locale, "ops.syncGenerateCap")} value={String(row.syncGenerateCap ?? "—")} />
              <DetailField
                label={t(locale, "ops.offlineQrVerify")}
                value={
                  row.offlineQrVerify === true
                    ? t(locale, "ops.offlineQrVerifyOn")
                    : row.offlineQrVerify === false
                      ? t(locale, "ops.offlineQrVerifyOff")
                      : "—"
                }
              />
            </DetailFieldGrid>
          </DetailPanel>
          </>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.selfTest")}>
            <MutationForm action={dotcodeSelfTestAction} locale={locale}>
              <SubmitButton locale={locale}>{t(locale, "ops.selfTest")}</SubmitButton>
            </MutationForm>
          </LifecycleAside>
        }
      />
    </>
  );
}
