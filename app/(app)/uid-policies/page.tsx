import { getMarkingTypes } from "@/lib/api/reference";
import { listUidPolicies } from "@/lib/api/uid";
import { UidPolicyForm } from "@/components/forms/UidPolicyForm";
import { UidPolicyOverview } from "@/components/uid/UidPolicyOverview";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveUid, canCreateUid } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import {
  defaultUidPolicyValues,
  matchUidPolicies,
  pickUidPolicy,
} from "@/lib/uid-policy";

export default async function UidPoliciesPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const [allPolicies, markingTypes] = await Promise.all([
    query((token) => listUidPolicies(token)),
    query((token) => getMarkingTypes(token)),
  ]);

  if (!allPolicies.ok) {
    return <PageFailure locale={locale} error={allPolicies.error} />;
  }

  const platform = matchUidPolicies(allPolicies.data);
  const scoped = {
    draft: platform.filter((policy) => policy.status === "DRAFT"),
    pending: platform.filter((policy) => policy.status === "PENDING_APPROVAL"),
    active: platform.filter((policy) => policy.status === "ACTIVE"),
  };
  const live = pickUidPolicy(scoped.active);
  const draft = pickUidPolicy(scoped.draft);
  const pending = pickUidPolicy(scoped.pending);
  const canCreate = canCreateUid(user);
  const values = defaultUidPolicyValues(live);

  return (
    <>
      <PageHeader
        title={t(locale, "uid.title")}
        description={t(locale, "uid.scopeDefault")}
        locale={locale}
      />

      <UidPolicyOverview locale={locale} live={live} draft={draft} pending={pending} />

      <PageSection title={t(locale, "uid.allPolicies")}>
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          rowIds={platform.map((policy) => policy.id)}
          viewHref="/uid-policies/{id}"
          editHref="/uid-policies/{id}"
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "common.status"),
            t(locale, "common.priority"),
          ]}
          empty={t(locale, "uid.empty")}
          create={
            canCreate
              ? {
                  label: t(locale, "uid.newPolicy"),
                  title: t(locale, "uid.createTitle"),
                  description: t(locale, "uid.createBody"),
                  form: (
                    <UidPolicyForm
                      locale={locale}
                      values={values}
                      markingTypes={markingTypes}
                      modal
                    />
                  ),
                }
              : undefined
          }
          rows={platform.map((policy) => [
            <span key={policy.id} className="font-mono font-medium">
              {policy.code}
            </span>,
            <BilingualName
              key={`${policy.id}-n`}
              en={policy.nameEn}
              am={policy.nameAm}
              locale={locale}
            />,
            <StatusBadge key={`${policy.id}-s`} status={policy.status} locale={locale} />,
            policy.priority ?? "—",
          ])}
        />
      </PageSection>
    </>
  );
}
