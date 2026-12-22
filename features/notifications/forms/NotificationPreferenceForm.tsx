import { saveNotificationPreferenceAction } from "@/features/notifications/actions";
import type { NotificationPreference } from "@/lib/api/types";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function NotificationPreferenceForm({
  locale,
  category,
  current,
}: {
  locale: Locale;
  category: string;
  current?: NotificationPreference;
}) {
  return (
    <MutationForm
      action={saveNotificationPreferenceAction}
      locale={locale}
      className="grid gap-4"
      successKey="platform.preferenceSaved"
    >
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="enabled" value="false" />
      <SwitchField
        name="enabled"
        value="true"
        label={t(locale, "platform.inAppEnabled")}
        defaultChecked={current?.enabled !== false}
      />
      <TextField
        label={t(locale, "platform.quietStart")}
        type="time"
        name="quietHoursStart"
        defaultValue={current?.quietHoursStart ?? ""}
      />
      <TextField
        label={t(locale, "platform.quietEnd")}
        type="time"
        name="quietHoursEnd"
        defaultValue={current?.quietHoursEnd ?? ""}
      />
      <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
    </MutationForm>
  );
}
