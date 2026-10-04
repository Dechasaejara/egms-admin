"use client";

import { useState } from "react";
import { upsertComplianceRuleAction } from "@/lib/actions/compliance-rules-admin";
import type { ComplianceRule } from "@/lib/api/types";
import {
  GeneralRuleExpressionFields,
  VerificationRuleExpressionFields,
} from "@/components/forms/ComplianceRuleExpressionFields";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { t, type Locale } from "@/lib/i18n";

const RULE_CATEGORIES = ["VERIFICATION", "LICENSING", "STAMPS", "GENERAL"] as const;
const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

function RuleIdentityFields({
  locale,
  rule,
  category,
  onCategoryChange,
  span2,
}: {
  locale: Locale;
  rule?: ComplianceRule;
  category: string;
  onCategoryChange: (value: string) => void;
  span2: string;
}) {
  return (
    <>
      {rule ? <input type="hidden" name="code" value={rule.code} /> : null}
      <Field label={t(locale, "common.code")}>
        <input
          className="field font-mono"
          name={rule ? undefined : "code"}
          defaultValue={rule?.code}
          readOnly={Boolean(rule)}
          disabled={Boolean(rule)}
          required={!rule}
          autoComplete="off"
        />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input
          className="field"
          name="name"
          defaultValue={rule?.name ?? ""}
          required
          autoComplete="off"
        />
      </Field>
      <DropdownField
        label={t(locale, "admin.ruleCategory")}
        locale={locale}
        name="category"
        required
        value={category}
        onValueChange={onCategoryChange}
        options={RULE_CATEGORIES.map((item) => ({
          value: item,
          label: item,
        }))}
      />
      <DropdownField
        label={t(locale, "verification.severity")}
        locale={locale}
        name="severity"
        defaultValue={rule?.severity ?? "HIGH"}
        options={SEVERITIES.map((severity) => ({
          value: severity,
          label: t(locale, `status.${severity}`),
        }))}
      />
      <SwitchField
        name="enabled"
        label={t(locale, "admin.enabled")}
        defaultChecked={rule?.enabled !== false}
        className={span2}
      />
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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const [category, setCategory] = useState(rule?.category ?? defaultCategory);

  return (
    <>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <RuleIdentityFields
        locale={locale}
        rule={rule}
        category={category}
        onCategoryChange={setCategory}
        span2={span2}
      />
      {category === "VERIFICATION" ? (
        <VerificationRuleExpressionFields
          locale={locale}
          expression={rule?.expression as Record<string, unknown> | undefined}
          spanClassName={span2}
        />
      ) : (
        <GeneralRuleExpressionFields
          locale={locale}
          expression={rule?.expression as Record<string, unknown> | undefined}
          spanClassName={span2}
        />
      )}
      <SubmitButton
        locale={locale}
        className={modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`}
      >
        {t(locale, rule ? "common.update" : "common.save")}
      </SubmitButton>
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
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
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
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      <ComplianceRuleFormBody locale={locale} rule={rule} modal={modal} />
    </MutationForm>
  );
}
