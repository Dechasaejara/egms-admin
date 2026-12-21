import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { getDotcodeStatusForFeature } from "@/features/issuance/api";
import { dotcodeSelfTestAction } from "@/lib/actions/operations";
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
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";
import { isDotcodeIssuanceEnabled, dotcodeIssuanceMode } from "@/lib/dotcode-issuance";
import type { DotcodeStatus } from "@/lib/api/types";

function yesNo(locale: Locale, value?: boolean) {
  return value ? t(locale, "admin.enabled") : "—";
}

async function loadIssuanceModel(
  actor: AuthUser,
): Promise<FeatureResult<DotcodeStatus>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };
  const status = await query((token) => getDotcodeStatusForFeature(token));
  if (!status.ok) return { kind: "error", error: status.error };
  return { kind: "ok", data: status.data };
}

export async function IssuancePage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadIssuanceModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data;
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
                <DetailField
                  label={t(locale, "ops.labAllowed")}
                  value={yesNo(locale, row.labAllowed)}
                />
                <DetailField
                  label={t(locale, "ops.hsmReady")}
                  value={yesNo(locale, row.hsmReady)}
                />
                <DetailField
                  label={t(locale, "ops.keysFromEnv")}
                  value={yesNo(locale, row.keysFromEnv)}
                />
                <DetailField
                  label={t(locale, "ops.syncGenerateCap")}
                  value={String(row.syncGenerateCap ?? "—")}
                />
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
