import { upsertFeatureFlagAction } from "@/lib/actions/admin";
import { listFeatureFlags } from "@/lib/api/admin";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function FeatureFlagsPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const flags = await query((token) => listFeatureFlags(token));
  if (!flags.ok) {
    return <PageFailure locale={locale} error={flags.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "admin.flagsTitle")}
        description={t(locale, "admin.flagsBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={flags.data.map((flag) => flag.id ?? flag.key)}
        columns={[
          t(locale, "admin.flagKey"),
          t(locale, "common.status"),
          t(locale, "admin.rollout"),
          t(locale, "admin.environment"),
        ]}
        empty={t(locale, "admin.emptyFlags")}
        rows={flags.data.map((flag) => [
          <span key={`${flag.key}-k`} className="font-mono">
            {flag.key}
          </span>,
          <StatusBadge key={`${flag.key}-s`} status={flag.status} locale={locale} />,
          String(flag.rolloutPercent ?? 0),
          flag.environment ?? "default",
        ])}
      />
      <MutationForm
        action={upsertFeatureFlagAction}
        locale={locale}
        className="card grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label={t(locale, "admin.flagKey")}>
          <input className="field font-mono" name="key" required />
        </Field>
        <Field label={t(locale, "common.status")}>
          <select className="field" name="status" defaultValue="DISABLED">
            {FEATURE_FLAG_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "admin.rollout")}>
          <input className="field" name="rolloutPercent" type="number" min={0} max={100} defaultValue={0} />
        </Field>
        <Field label={t(locale, "admin.environment")}>
          <input className="field" name="environment" defaultValue="default" />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t(locale, "admin.targeting")}>
            <textarea className="field font-mono" name="targetingRules" rows={4} />
          </Field>
        </div>
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
