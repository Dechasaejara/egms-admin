import { upsertWorkflowAction } from "@/lib/actions/admin";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { t, type Locale } from "@/lib/i18n";
import { workflowDefinitionDefaults } from "@/lib/workflow-form";
import type { WorkflowDefinition } from "@/lib/api/types";

export function CreateWorkflowForm({
  locale,
  workflow,
  modal = false,
}: {
  locale: Locale;
  workflow?: WorkflowDefinition;
  modal?: boolean;
}) {
  const defaults = workflowDefinitionDefaults(workflow?.definition);

  return (
    <MutationForm
      action={upsertWorkflowAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid max-w-3xl"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "common.code")}>
        <input
          className="field font-mono"
          name="code"
          defaultValue={workflow?.code}
          readOnly={Boolean(workflow)}
          disabled={Boolean(workflow)}
          required
          autoComplete="off"
        />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input
          className="field"
          name="name"
          defaultValue={workflow?.name}
          required
          autoComplete="off"
        />
      </Field>
      <Field label={t(locale, "admin.entityType")}>
        <input
          className="field"
          name="entityType"
          defaultValue={workflow?.entityType}
          required
          autoComplete="off"
        />
      </Field>
      <Field label={t(locale, "admin.workflowVersion")}>
        <input
          className="field"
          name="definitionVersion"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.version}
          required
        />
      </Field>
      <SwitchField
        name="isActive"
        label={t(locale, "admin.active")}
        defaultChecked={workflow?.isActive !== false}
        className="sm:col-span-2"
      />
      <div className="sm:col-span-2">
        <Field label={t(locale, "admin.workflowDescription")}>
          <textarea
            className="field min-h-24"
            name="definitionDescription"
            defaultValue={defaults.description}
            placeholder={t(locale, "admin.workflowDescriptionPlaceholder")}
          />
        </Field>
      </div>
      <p className="text-sm text-ink-soft sm:col-span-2">{t(locale, "admin.workflowFormHint")}</p>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
