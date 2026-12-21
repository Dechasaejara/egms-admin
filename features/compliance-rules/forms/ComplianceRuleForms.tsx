"use client";

import { useState } from "react";
import { upsertComplianceRuleAction } from "@/lib/actions/compliance-rules-admin";
import type { ComplianceRule } from "@/lib/api/types";
import {
  GeneralRuleExpressionFields,
  VerificationRuleExpressionFields,
} from "@/features/compliance-rules/forms/ComplianceRuleExpressionFields";
import {
  COMPLIANCE_RULE_CATEGORIES,
  COMPLIANCE_RULE_SEVERITIES,
} from "@/features/compliance-rules/schemas";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FORM_GRID_FULL_CLASS,
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

function RuleIdentityFields({
  locale,
  rule,
  category,
  onCategoryChange,
}: {
  locale: Locale;
  rule?: ComplianceRule;
  category: string;
  onCategoryChange: (value: string) => void;
}) {
  return (
    <>
      {rule ? <input type="hidden" name="code" value={rule.code} /> : null}
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.code")}
          name={rule ? undefined : "code"}
          defaultValue={rule?.code}
          readOnly={Boolean(rule)}
          disabled={Boolean(rule)}
          required={!rule}
          autoComplete="off"
          className="font-mono"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.name")}
          name="name"
          defaultValue={rule?.name ?? ""}
          required
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <DropdownField
          label={t(locale, "admin.ruleCategory")}
          locale={locale}
          name="category"
          required
          value={category}
          onValueChange={onCategoryChange}
          options={COMPLIANCE_RULE_CATEGORIES.map((item) => ({
            value: item,
            label: item,
          }))}
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <DropdownField
          label={t(locale, "verification.severity")}
          locale={locale}
          name="severity"
          defaultValue={rule?.severity ?? "HIGH"}
          options={COMPLIANCE_RULE_SEVERITIES.map((severity) => ({
            value: severity,
            label: t(locale, `status.${severity}`),
          }))}
        />
      </FormGridItem>
      <FormGridRow>
        <SwitchField
          name="enabled"
          label={t(locale, "admin.enabled")}
          defaultChecked={rule?.enabled !== false}
          className={FORM_GRID_FULL_CLASS}
        />
      </FormGridRow>
    </>
  );
}

function ComplianceRuleFormBody({
  locale,
  rule,
  modal,
  defaultCategory = "VERIFICATION",
}: {
  locale: Locale;
  rule?: ComplianceRule;
  modal?: boolean;
  defaultCategory?: string;
}) {
  const [category, setCategory] = useState(rule?.category ?? defaultCategory);

  return (
    <>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <RuleIdentityFields
          locale={locale}
          rule={rule}
          category={category}
          onCategoryChange={setCategory}
        />
        {category === "VERIFICATION" ? (
          <VerificationRuleExpressionFields
            locale={locale}
            expression={rule?.expression as Record<string, unknown> | undefined}
          />
        ) : (
          <GeneralRuleExpressionFields
            locale={locale}
            expression={rule?.expression as Record<string, unknown> | undefined}
          />
        )}
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : undefined}>
            {t(locale, rule ? "common.update" : "common.save")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </>
  );
}

export function CreateComplianceRuleForm({
  locale,
  modal = false,
  defaultCategory = "VERIFICATION",
}: {
  locale: Locale;
  modal?: boolean;
  defaultCategory?: string;
}) {
  return (
    <MutationForm
      action={upsertComplianceRuleAction}
      locale={locale}
      className={modal ? undefined : modalFormShellClass(false, true)}
    >
      <ComplianceRuleFormBody
        locale={locale}
        modal={modal}
        defaultCategory={defaultCategory}
      />
    </MutationForm>
  );
}

export function EditComplianceRuleForm({
  locale,
  rule,
  modal = false,
}: {
  locale: Locale;
  rule: ComplianceRule;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={upsertComplianceRuleAction}
      locale={locale}
      className={modal ? undefined : modalFormShellClass(false, true)}
    >
      <ComplianceRuleFormBody locale={locale} rule={rule} modal={modal} />
    </MutationForm>
  );
}
