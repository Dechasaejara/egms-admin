import { AnalyticsTrendPanel } from "@/components/analytics/AnalyticsTrendPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { ANALYTICS_METRIC_CODES } from "@/lib/api/types";
import { getAnalyticsTrendsForAdmin } from "@/lib/api/analytics";
import { canReadAnalytics } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

function metricLabel(locale: Locale, code: string) {
  const key = `analytics.metrics.${code.replace(/\./g, "_")}`;
  const label = t(locale, key);
  return label === key ? code : label;
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadAnalytics(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { days: daysParam } = await searchParams;
  const days = daysParam ? Math.min(Math.max(Number(daysParam) || 30, 7), 90) : 30;

  const trends = await Promise.all(
    ANALYTICS_METRIC_CODES.map((metricCode) =>
      query((token) => getAnalyticsTrendsForAdmin(token, metricCode, days)),
    ),
  );

  const firstError = trends.find((item) => !item.ok);
  if (firstError && !firstError.ok) {
    return <PageFailure locale={locale} error={firstError.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "analytics.title")}
        description={t(locale, "analytics.description")}
        meta={
          <span>
            {t(locale, "analytics.window")}: {days} {t(locale, "analytics.days")}
          </span>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {ANALYTICS_METRIC_CODES.map((metricCode, index) => {
          const trend = trends[index];
          if (!trend?.ok) return null;
          return (
            <AnalyticsTrendPanel
              key={metricCode}
              locale={locale}
              trend={trend.data}
              metricLabel={metricLabel(locale, metricCode)}
            />
          );
        })}
      </div>
    </>
  );
}
