import { saveNotificationPreferenceAction } from "@/lib/actions/notifications";
import { listNotificationPreferences } from "@/lib/api/notifications";
import { NOTIFICATION_CATEGORIES } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadNotifications } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function NotificationPreferencesPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
    if (!canReadNotifications(user)) return <ForbiddenState locale={locale} />;

  const preferences = await query((token) => listNotificationPreferences(token));
  if (!preferences.ok) return <PageFailure locale={locale} error={preferences.error} />;
  const saved = Array.isArray(preferences.data) ? preferences.data : [];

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
              <DetailPanel key={category} title={t(locale, `notifications.categories.${category}`)}>
              <MutationForm
                action={saveNotificationPreferenceAction}
                locale={locale}
                className="grid gap-4"
                successKey="platform.preferenceSaved"
              >
                <input type="hidden" name="category" value={category} />
                <input type="hidden" name="enabled" value="false" />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="enabled" value="true" defaultChecked={current?.enabled !== false} />
                  {t(locale, "platform.inAppEnabled")}
                </label>
                <Field label={t(locale, "platform.quietStart")}>
                  <input className="field" type="time" name="quietHoursStart" defaultValue={current?.quietHoursStart ?? ""} />
                </Field>
                <Field label={t(locale, "platform.quietEnd")}>
                  <input className="field" type="time" name="quietHoursEnd" defaultValue={current?.quietHoursEnd ?? ""} />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
              </MutationForm>
              </DetailPanel>
            );
          })}
        </div>
      </PageListShell>
    </>
  );
}
