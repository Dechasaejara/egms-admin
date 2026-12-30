"use client";

import { useState } from "react";
import {
  createInspectionTemplateAction,
  deleteInspectionTemplateAction,
  updateInspectionTemplateAction,
} from "@/features/inspection-templates/actions";
import { defaultChecklistJson } from "@/features/inspection-templates/inspection-templates-helpers";
import { INSPECTION_TYPES, type InspectionTemplate } from "@/lib/api/types";
import { BilingualField } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Card";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextArea, TextField } from "@/components/ui/TextField";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { RequiredFieldsHint } from "@/components/ui/RequiredFieldsHint";
import { t, type Locale } from "@/lib/i18n";
import { RECORD_STATUSES } from "@/lib/api/types";

const STATUS_OPTIONS = RECORD_STATUSES.map((value) => ({ value, label: value }));

function TemplateFields({
  locale,
  template,
}: {
  locale: Locale;
  template?: InspectionTemplate;
}) {
  const inspectionTypeLabel = t(locale, "admin.inspectionType");  // pragma: allowlist secret
  return (
    <>
      <FormGridItem span={6}>
        {!template ? (
          <TextField
            label={t(locale, "common.code")}
            name="code"
            required
            autoComplete="off"
            className="font-mono"
          />
        ) : (
          <TextField
            label={t(locale, "common.code")}
            value={template.code ?? template.id}
            readOnly
            disabled
            className="font-mono"
          />
        )}
      </FormGridItem>
      <FormGridRow>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          required
          enDefault={template?.nameEn}
          amDefault={template?.nameAm}
        />
      </FormGridRow>
      <FormGridItem span={6}>
        {template ? (
          <TextField
            label={inspectionTypeLabel}
            value={titleCase(String(template.inspectionType))}
            readOnly
            disabled
          />
        ) : (
          <DropdownField
            label={inspectionTypeLabel}
            locale={locale}
            name="inspectionType"
            required
            defaultValue={INSPECTION_TYPES[0]}
            options={INSPECTION_TYPES.map((type) => ({
              value: type,
              label: titleCase(type),
            }))}
          />
        )}
      </FormGridItem>
      {template ? (
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue={template.status ?? "ACTIVE"}
            options={STATUS_OPTIONS.map((option) => ({
              value: option.value,
              label: t(locale, `status.${option.value}`),
            }))}
          />
        </FormGridItem>
      ) : null}
      <FormGridRow>
        <SwitchField
          name="isDefault"
          label={t(locale, "admin.defaultTemplate")}
          defaultChecked={template?.isDefault}
        />
      </FormGridRow>
      <FormGridRow>
        <TextArea
          label={t(locale, "admin.checklistJson")}
          name="checklistJson"
          defaultValue={defaultChecklistJson(template)}
          spellCheck={false}
          className="min-h-40 font-mono text-xs"
        />
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "admin.checklistJsonHint")}</p>
      </FormGridRow>
    </>
  );
}

export function CreateInspectionTemplateForm({
  locale,
  modal = true,
}: {
  locale: Locale;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createInspectionTemplateAction}
      locale={locale}
      validateKey="inspectionTemplate"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <RequiredFieldsHint locale={locale} />
      <FormGrid className={formGridClass(modal)}>
        <TemplateFields locale={locale} />
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}

export function EditInspectionTemplateForm({
  locale,
  template,
  modal = true,
}: {
  locale: Locale;
  template: InspectionTemplate;
  modal?: boolean;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-4">
      <MutationForm
        action={updateInspectionTemplateAction.bind(null, template.id)}
        locale={locale}
      >
        {modal ? <input type="hidden" name="_modal" value="1" /> : null}
        <FormGrid className={formGridClass(modal)}>
          <TemplateFields locale={locale} template={template} />
          <FormGridRow className="flex justify-end">
            <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
          </FormGridRow>
        </FormGrid>
      </MutationForm>
      <Surface>
        <p className="font-medium">{t(locale, "common.confirmDestructive")}</p>
        {confirmDelete ? (
          <WorkflowForm
            locale={locale}
            action={deleteInspectionTemplateAction.bind(null, template.id)}
            label={t(locale, "common.remove")}
            variant="danger"
          />
        ) : (
          <Button
            type="button"
            variant="danger"
            className="mt-3"
            onClick={() => setConfirmDelete(true)}
          >
            {t(locale, "common.remove")}
          </Button>
        )}
      </Surface>
    </div>
  );
}
