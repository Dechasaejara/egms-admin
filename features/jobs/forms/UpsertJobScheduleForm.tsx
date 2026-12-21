import { upsertJobScheduleAction } from "@/lib/actions/admin";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import { JOB_SCHEDULE_TIMEZONE_DEFAULT } from "@/features/jobs/schemas";
import { t, type Locale } from "@/lib/i18n";

export function UpsertJobScheduleForm({
  locale,
  modal = true,
}: {
  locale: Locale;
  modal?: boolean;
}) {
  return (
    <MutationForm action={upsertJobScheduleAction} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.jobCode")}
            name="jobCode"
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.cron")}
            name="cron"
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridRow>
          <TextField
            label={t(locale, "admin.timezone")}
            name="timezone"
            defaultValue={JOB_SCHEDULE_TIMEZONE_DEFAULT}
            autoComplete="off"
          />
        </FormGridRow>
        <FormGridRow>
          <SwitchField
            name="enabled"
            label={t(locale, "admin.enabled")}
            defaultChecked
          />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
