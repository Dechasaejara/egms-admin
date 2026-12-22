import { updateStampAutoGenerateAction } from "@/lib/actions/admin";
import { listUidPolicies } from "@/lib/api/uid";
import type { UidPolicy } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageSection } from "@dechasaejara/react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { loadBusinessStampOrderConfig } from "@/features/stamps/lib/stamp-issue-cap";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";
import { uidPolicyOptionLabel } from "@/lib/uid-policy";

export async function UidAutoGeneratePanel({ locale }: { locale: Locale }) {
  const [config, policies] = await Promise.all([
    loadBusinessStampOrderConfig(),
    query((token) => listUidPolicies(token, { status: "ACTIVE" })),
  ]);
  const activePolicies: UidPolicy[] = policies.ok ? policies.data : [];
  const enabled = config?.autoGenerateEnabled ?? false;
  const selectedPolicyId = config?.autoGenerateSerializationRuleId ?? "";

  return (
    <PageSection title={t(locale, "uid.autoGenerateTitle")} className="mb-4">
      <p className="text-sm text-ink-soft">{t(locale, "uid.autoGenerateBody")}</p>
      {enabled ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status="ACTIVE" locale={locale} />
          <span className="text-sm text-ink-soft">{t(locale, "uid.autoGenerateOnHint")}</span>
        </div>
      ) : null}
      <MutationForm
        action={updateStampAutoGenerateAction}
        locale={locale}
        className="page-form-grid mt-4"
        successMessage={t(locale, "uid.autoGenerateSaved")}
        refreshOnSettle
      >
        <label className="page-form-grid-span-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="autoGenerateEnabled"
            defaultChecked={enabled}
            className="checkbox"
          />
          <span>{t(locale, "uid.autoGenerateEnable")}</span>
        </label>
        {activePolicies.length === 0 ? (
          <p className="page-form-grid-span-2 text-sm text-bad">
            {t(locale, "uid.noActivePolicies")}
          </p>
        ) : (
          <DropdownField
            label={t(locale, "uid.autoGeneratePolicy")}
            locale={locale}
            name="autoGenerateSerializationRuleId"
            defaultValue={selectedPolicyId}
            required
            placeholder={t(locale, "uid.autoGeneratePolicyPlaceholder")}
            options={activePolicies.map((policy) => ({
              value: policy.id,
              label: uidPolicyOptionLabel(locale, policy),
              searchText: [policy.code, policy.nameEn, policy.nameAm].filter(Boolean).join(" "),
            }))}
          />
        )}
        <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
          {t(locale, "common.save")}
        </SubmitButton>
      </MutationForm>
    </PageSection>
  );
}