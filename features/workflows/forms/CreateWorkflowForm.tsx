import { upsertWorkflowAction } from "@/lib/actions/admin";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextArea, TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import { workflowDefinitionDefaults } from "@/features/workflows/workflow-form";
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
    <MutationForm action={upsertWorkflowAction} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={modal ? formGridClass(modal) : `${formGridClass(modal)} max-w-3xl`}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.code")}
            name="code"
            defaultValue={workflow?.code}
            readOnly={Boolean(workflow)}
            disabled={Boolean(workflow)}
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.name")}
            name="name"
            defaultValue={workflow?.name}
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.entityType")}
            name="entityType"
            defaultValue={workflow?.entityType}
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.workflowVersion")}
            name="definitionVersion"
            type="number"
            min={1}
            step={1}
            defaultValue={defaults.version}
            required
          />
        </FormGridItem>
        <FormGridRow>
          <SwitchField
            name="isActive"
            label={t(locale, "admin.active")}
            defaultChecked={workflow?.isActive !== false}
          />
        </FormGridRow>
        <FormGridRow>
          <TextArea
            label={t(locale, "admin.workflowDescription")}
            name="definitionDescription"
            defaultValue={defaults.description}
            placeholder={t(locale, "admin.workflowDescriptionPlaceholder")}
            rows={3}
          />
        </FormGridRow>
        <FormGridRow>
          <p className="text-sm text-ink-soft">{t(locale, "admin.workflowFormHint")}</p>
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
