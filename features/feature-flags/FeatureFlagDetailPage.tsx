import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser, FeatureFlag } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { listFeatureFlagsLookupForFeature } from "@/features/feature-flags/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { featureFlagEffectKey } from "@/features/feature-flags/feature-flag-effects";
import { featureFlagTargetingDefaults } from "@/features/feature-flags/feature-flag-form";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const active = normalizeStatus(flag.status) === "ACTIVE";
  const rolloutLabel = String(flag.rolloutPercent ?? 0);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/feature-flags"
        parentLabel={t(locale, "nav.featureFlags")}
        currentLabel={flag.key}
        entityCode={flag.key}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={flag.key}
        subtitle={effectKey ? t(locale, effectKey) : undefined}
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={flag.status}
        meta={[
          {
            id: "rollout",
            label: t(locale, "common.quantity"),
            value: rolloutLabel,
            icon: "record",
          },
          {
            id: "environment",
            label: t(locale, "ops.nodeEnv"),
            value: flag.environment ?? "default",
            icon: "org",
          },
          {
            id: "effect",
            label: t(locale, "common.description"),
            value: effectKey ? t(locale, effectKey) : undefined,
            icon: "uid",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "rollout",
            label: t(locale, "common.quantity"),
            value: `${rolloutLabel}%`,
            tone: "primary",
            icon: "record",
            tabId: "flag-overview",
          },
          {
            id: "environment",
            label: t(locale, "ops.nodeEnv"),
            value: flag.environment ?? "default",
            tone: "blue",
            icon: "org",
            tabId: "flag-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="flag-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewCard
              title={t(locale, "nav.featureFlags")}
              description={t(locale, "common.lifecycleHint")}
              icon="record"
            >
              <DetailFieldGrid>
                <DetailField
                  icon="uid"
                  label={t(locale, "common.code")}
                  value={flag.key}
                  mono
                />
                <DetailField
                  icon="overview"
                  label={t(locale, "common.status")}
                  value={flag.status}
                />
                <DetailField
                  icon="record"
                  label={t(locale, "common.description")}
                  value={effectKey ? t(locale, effectKey) : undefined}
                />
                <DetailField
                  icon="record"
                  label={t(locale, "common.quantity")}
                  value={rolloutLabel}
                />
                <DetailField
                  icon="org"
                  label={t(locale, "ops.nodeEnv")}
                  value={flag.environment ?? "default"}
                />
                <DetailField
                  icon="org"
                  label={t(locale, "common.organizationId")}
                  value={targeting.organizationId || undefined}
                  mono
                />
                <DetailField
                  icon="pin"
                  label={t(locale, "nav.regions")}
                  value={targeting.regionId || undefined}
                  mono
                />
              </DetailFieldGrid>
            </DetailOverviewCard>
          </DetailPanel>
        }
      />
    </>
  );
}