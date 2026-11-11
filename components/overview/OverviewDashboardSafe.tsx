import { OverviewDashboard } from "@/components/overview/OverviewPanels";
import { SectionFailure } from "@/components/ui/QueryState";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { rethrowIfNext } from "@/lib/query";

/** Home dashboard — never take down the shell on parse/fetch edge cases. */
export async function OverviewDashboardSafe({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  try {
    return await OverviewDashboard({ locale, user });
  } catch (error) {
    rethrowIfNext(error);
    return <SectionFailure locale={locale} message={t(locale, "error.unavailable")} />;
  }
}
