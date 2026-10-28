import { notFound } from "next/navigation";
import { listFeatureFlags } from "@/lib/api/admin";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { featureFlagEffectKey } from "@/lib/feature-flag-effects";
import { featureFlagTargetingDefaults } from "@/lib/feature-flag-form";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function FeatureFlagDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const flags = await query((token) => listFeatureFlags(token));
  if (!flags.ok) {
    return <PageFailure locale={locale} error={flags.error} />;
  }

  const flag = flags.data.find((item) => item.id === id || item.key === id);
  if (!flag) notFound();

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
              <DetailField label={t(locale, "admin.flagKey")} value={flag.key} mono />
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
