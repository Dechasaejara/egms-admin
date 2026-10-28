"use client";

import { useState } from "react";
import {
  createInspectionTemplateAction,
  deleteInspectionTemplateAction,
  updateInspectionTemplateAction,
} from "@/lib/actions/inspection-templates";
import { defaultChecklistJson } from "@/lib/inspection-templates";
import { INSPECTION_TYPES, type InspectionTemplate } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

function TemplateFields({
  locale,
  template,
}: {
  locale: Locale;
  template?: InspectionTemplate;
}) {
  return (
    <>
      {!template ? (
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required autoComplete="off" />
        </Field>
      ) : (
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" value={template.code ?? template.id} readOnly disabled />
        </Field>
      )}
      <div className="sm:col-span-2">
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          required
          enDefault={template?.nameEn}
          amDefault={template?.nameAm}
        />
      </div>
      <DropdownField
        label={t(locale, "admin.inspectionType")}
        locale={locale}
        name="inspectionType"
        required
        defaultValue={template?.inspectionType ?? INSPECTION_TYPES[0]}
        options={INSPECTION_TYPES.map((type) => ({
          value: type,
          label: titleCase(type),
        }))}
      />
      {template ? (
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
      ) : null}
      <SwitchField
        name="isDefault"
        label={t(locale, "admin.defaultTemplate")}
        defaultChecked={template?.isDefault}
      />
      <div className="sm:col-span-2">
        <Field label={t(locale, "admin.checklistJson")}>
          <textarea
            className="field min-h-40 font-mono text-xs"
            name="checklistJson"
            defaultValue={defaultChecklistJson(template)}
            spellCheck={false}
          />
        </Field>
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "admin.checklistJsonHint")}</p>
      </div>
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
      className="grid gap-4 sm:grid-cols-2"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <TemplateFields locale={locale} />
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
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
        className="grid gap-4 sm:grid-cols-2"
      >
        {modal ? <input type="hidden" name="_modal" value="1" /> : null}
        <TemplateFields locale={locale} template={template} />
        <div className="col-span-full flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </div>
      </MutationForm>
      <div className="rounded-[var(--radius-card)] border border-line p-4">
        <p className="font-medium">{t(locale, "common.confirmDestructive")}</p>
        {confirmDelete ? (
          <WorkflowForm
            locale={locale}
            action={deleteInspectionTemplateAction.bind(null, template.id)}
            label={t(locale, "common.remove")}
            variant="danger"
          />
        ) : (
          <button
            type="button"
            className="btn btn-danger mt-3"
            onClick={() => setConfirmDelete(true)}
          >
            {t(locale, "common.remove")}
          </button>
        )}
      </div>
    </div>
  );
}
