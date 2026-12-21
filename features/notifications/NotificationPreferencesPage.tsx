import "server-only";

import type { AuthUser, NotificationPreference } from "@/lib/api/types";
import { NOTIFICATION_CATEGORIES } from "@/lib/api/types";
import { canReadNotifications } from "@/lib/auth/permissions";
import { listNotificationPreferencesForFeature } from "@/features/notifications/api";
import { NotificationPreferenceForm } from "@/features/notifications/forms/NotificationPreferenceForm";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query, type FeatureResult } from "@/lib/query";

async function loadNotificationPreferencesModel(
  actor: AuthUser,
): Promise<FeatureResult<NotificationPreference[]>> {
  if (!canReadNotifications(actor)) return { kind: "forbidden" };
  const preferences = await query((token) =>
    listNotificationPreferencesForFeature(token),
  );
  if (!preferences.ok) return { kind: "error", error: preferences.error };
  return { kind: "ok", data: preferences.data };
}

export async function NotificationPreferencesPage({
  locale,
  actor,
}: {
  locale: Locale;
  actor: AuthUser;
}) {
  const model = await loadNotificationPreferencesModel(actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const saved = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "notifications.preferences")}
        description={t(locale, "platform.preferencesBody")}
      />
      <PageListShell>
        <div className="grid gap-4">
          {NOTIFICATION_CATEGORIES.map((category) => {
            const current = saved.find(
              (row) => row.category === category && row.channel === "IN_APP",
            );
            return (
              <DetailPanel
                key={category}
                title={t(locale, `notifications.categories.${category}`)}
              >
                <NotificationPreferenceForm
                  locale={locale}
                  category={category}
                  current={current}
                />
              </DetailPanel>
            );
          })}
        </div>
      </PageListShell>
    </>
  );
}
