import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/ui/QueryState";
import { OverviewDashboard } from "@/components/overview/OverviewPanels";
import { displayName } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OverviewPage() {
  const locale = await getLocale();
  const { user } = await requireAdminPortalSession();
  const name = displayName(user);
  const now = new Date();
  const today = formatDate(now.toISOString(), locale);
  const weekday = now.toLocaleDateString(locale === "am" ? "am-ET" : "en-GB", {
    weekday: "long",
  });

  return (
    <>
      <header className="overview-hero">
        <h1 className="overview-hero-title">{t(locale, "overview.greeting", { name })}</h1>
        <p className="overview-hero-desc">{t(locale, "overview.description")}</p>
        <p className="overview-hero-date">
          {today}
          <span aria-hidden> · </span>
          {weekday}
        </p>
      </header>
      <Suspense fallback={<DashboardSkeleton locale={locale} />}>
        <OverviewDashboard locale={locale} user={user} />
      </Suspense>
    </>
  );
}
