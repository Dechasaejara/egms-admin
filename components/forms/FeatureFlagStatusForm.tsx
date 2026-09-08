import { setFeatureFlagStatusAction } from "@/lib/actions/admin";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function FeatureFlagStatusForm({
  locale,
  flag,
}: {
  locale: Locale;
  flag: { id?: string | null; status?: string | null };
}) {
  if (!flag.id) return null;

  return (
    <MutationForm
      action={setFeatureFlagStatusAction.bind(null, flag.id)}
      locale={locale}
      className="flex flex-wrap items-end gap-2"
    >
      <div className="min-w-[10rem] flex-1">
        <DropdownField
          label={t(locale, "common.status")}
          locale={locale}
          name="status"
          searchable={false}
          clearable={false}
          defaultValue={flag.status ?? "DISABLED"}
          options={FEATURE_FLAG_STATUSES.map((status) => ({
            value: status,
            label: t(locale, `status.${status}`),
          }))}
        />
      </div>
      <SubmitButton locale={locale} className="w-full sm:w-auto">
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
