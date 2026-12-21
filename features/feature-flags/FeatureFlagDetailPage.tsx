import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser, FeatureFlag } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { listFeatureFlagsLookupForFeature } from "@/features/feature-flags/api";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { featureFlagEffectKey } from "@/lib/feature-flag-effects";
import { featureFlagTargetingDefaults } from "@/lib/feature-flag-form";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";

async function loadFeatureFlagDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<FeatureFlag>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const flags = await query((token) => listFeatureFlagsLookupForFeature(token));
  if (!flags.ok) return { kind: "error", error: flags.error };

  const flag = flags.data.find((item) => item.id === id || item.key === id);
  if (!flag) notFound();
  return { kind: "ok", data: flag };
}

export async function FeatureFlagDetailPage({
  locale,
  actor,
  flagId,
}: {
  locale: Locale;
  actor: AuthUser;
  flagId: string;
}) {
  const model = await loadFeatureFlagDetailModel(actor, flagId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const flag = model.data;
  const effectKey = featureFlagEffectKey(flag.key);
  const targeting = featureFlagTargetingDefaults(flag.targetingRules);

  return (
    <>
      <PageHeader
        locale={locale}
        title={flag.key}
        description={effectKey ? t(locale, effectKey) : t(locale, "admin.flagsBody")}
        status={flag.status}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "admin.flagKey")}
                value={flag.key}
                mono
              />
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={flag.status} locale={locale} />}
              />
              <DetailField
                label={t(locale, "admin.flagEffect")}
                value={effectKey ? t(locale, effectKey) : undefined}
              />
              <DetailField
                label={t(locale, "admin.rollout")}
                value={String(flag.rolloutPercent ?? 0)}
              />
              <DetailField
                label={t(locale, "admin.environment")}
                value={flag.environment ?? "default"}
              />
              <DetailField
                label={t(locale, "admin.targetOrganizationId")}
                value={targeting.organizationId || undefined}
                mono
              />
              <DetailField
                label={t(locale, "admin.targetRegionId")}
                value={targeting.regionId || undefined}
                mono
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
