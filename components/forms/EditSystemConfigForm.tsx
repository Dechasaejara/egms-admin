import { upsertConfigAction } from "@/lib/actions/admin";
import { SystemConfigValueFields } from "@/components/forms/SystemConfigValueFields";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { SystemConfig } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { isConfigRedacted } from "@/lib/system-config";

export function EditSystemConfigForm({
  locale,
  config,
  modal = false,
}: {
  locale: Locale;
  config: SystemConfig;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const redacted = isConfigRedacted(config);

  return (
    <MutationForm
      action={upsertConfigAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
      validateKey="systemConfig"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input type="hidden" name="key" value={config.key} />
      <Field label={t(locale, "admin.configKey")}>
        <input className="field font-mono" value={config.key} readOnly disabled />
      </Field>
      <Field label={t(locale, "admin.environment")}>
        <input
          className="field"
          name="environment"
          defaultValue={config.environment ?? "default"}
          autoComplete="off"
        />
      </Field>
      {redacted ? (
        <>
          <input type="hidden" name="skipValue" value="1" />
          <p className={`text-sm text-ink-soft ${span2}`}>{t(locale, "admin.redactedEditHint")}</p>
        </>
      ) : (
        <SystemConfigValueFields
          locale={locale}
          config={config}
          keyReadOnly
          modal={modal}
        />
      )}
      <div className={span2}>
        <Field label={t(locale, "common.notes")}>
          <input
            className="field"
            name="description"
            defaultValue={config.description ?? ""}
            autoComplete="off"
          />
        </Field>
      </div>
      <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
        <input type="checkbox" name="isSensitive" defaultChecked={config.isSensitive} />
        <span>{t(locale, "admin.sensitive")}</span>
      </label>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
