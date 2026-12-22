import { upsertConfigAction } from "@/lib/actions/admin";
import { SystemConfigValueFields } from "@/features/system-config/forms/SystemConfigValueFields";
import { Field } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  FORM_GRID_FULL_CLASS,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { SystemConfig } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { isConfigRedacted } from "@/features/system-config/system-config";

export function EditSystemConfigForm({
  locale,
  config,
  modal = false,
}: {
  locale: Locale;
  config: SystemConfig;
  modal?: boolean;
}) {
  const redacted = isConfigRedacted(config);

  return (
    <MutationForm action={upsertConfigAction} locale={locale} validateKey="systemConfig">
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input type="hidden" name="key" value={config.key} />
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <Field label={t(locale, "admin.configKey")}>
            <input className="field font-mono" value={config.key} readOnly disabled />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "admin.environment")}>
            <input
              className="field"
              name="environment"
              defaultValue={config.environment ?? "default"}
              autoComplete="off"
            />
          </Field>
        </FormGridItem>
        {redacted ? (
          <>
            <input type="hidden" name="skipValue" value="1" />
            <p className={`text-sm text-ink-soft ${FORM_GRID_FULL_CLASS}`}>
              {t(locale, "admin.redactedEditHint")}
            </p>
          </>
        ) : (
          <SystemConfigValueFields locale={locale} config={config} keyReadOnly modal={modal} />
        )}
        <FormGridRow>
          <Field label={t(locale, "common.notes")}>
            <input
              className="field"
              name="description"
              defaultValue={config.description ?? ""}
              autoComplete="off"
            />
          </Field>
        </FormGridRow>
        <FormGridRow>
          <label className="flex min-h-[var(--touch)] items-center gap-3">
            <input type="checkbox" name="isSensitive" defaultChecked={config.isSensitive} />
            <span>{t(locale, "admin.sensitive")}</span>
          </label>
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}