import { listOrganizations } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { getMarkingTypes } from "@/lib/api/reference";
import { listUidPolicies } from "@/lib/api/uid";
import type { UidPolicy } from "@/lib/api/types";
import { UidPolicyForm } from "@/components/forms/UidPolicyForm";
import { UidPreviewForm } from "@/components/forms/UidPreviewForm";
import { UidGeneratePanel } from "@/components/uid/UidGeneratePanel";
import { UidPolicyActions } from "@/components/uid/UidPolicyActions";
import { UidWorkflowRail } from "@/components/uid/UidWorkflowRail";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveUid, canCreateUid } from "@/lib/auth/permissions";
import { requireSession, resolveOrganization } from "@/lib/dal";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import {
  defaultUidPolicyValues,
  matchUidPolicies,
  pickUidPolicy,
  pickWorkingUidPolicy,
  uidWorkflowIndex,
} from "@/lib/uid-policy";
import { normalizeStatus } from "@/lib/workflow";

function PolicyFields({
  locale,
  policy,
}: {
  locale: Locale;
  policy: UidPolicy;
}) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <div>
        <dt className="label">{t(locale, "common.code")}</dt>
        <dd className="font-mono text-sm text-ink">{policy.code}</dd>
      </div>
      <div>
        <dt className="label">{t(locale, "common.template")}</dt>
        <dd className="font-mono text-sm text-ink">{policy.template ?? "—"}</dd>
      </div>
      <div>
        <dt className="label">{t(locale, "common.priority")}</dt>
        <dd className="text-sm text-ink">{policy.priority ?? "—"}</dd>
      </div>
      <div>
        <dt className="label">{t(locale, "common.validationRegex")}</dt>
        <dd className="font-mono text-sm text-ink">{policy.validationRegex ?? "—"}</dd>
      </div>
      <div>
        <dt className="label">{t(locale, "common.minLength")}</dt>
        <dd className="text-sm text-ink">{policy.minLength ?? "—"}</dd>
      </div>
      <div>
        <dt className="label">{t(locale, "common.maxLength")}</dt>
        <dd className="text-sm text-ink">{policy.maxLength ?? "—"}</dd>
      </div>
    </dl>
  );
}

export default async function UidPoliciesPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { organization } = await resolveOrganization();
  const orgId = organization?.id ?? null;
  const [drafts, pending, active, orgs, products, markingTypes] = await Promise.all([
    query((token) => listUidPolicies(token, { status: "DRAFT" })),
    query((token) => listUidPolicies(token, { status: "PENDING_APPROVAL" })),
    query((token) => listUidPolicies(token, { status: "ACTIVE" })),
    query((token) => listOrganizations(token)),
    orgId
      ? query((token) => listProducts(token, orgId))
      : Promise.resolve({ ok: true as const, data: [] }),
    query((token) => getMarkingTypes(token)),
  ]);

  if (!drafts.ok) {
    return <PageFailure locale={locale} error={drafts.error} />;
  }

  const working = pickWorkingUidPolicy(
    {
      draft: drafts.data,
      pending: pending.ok ? pending.data : [],
      active: active.ok ? active.data : [],
    },
    orgId,
  );
  const live = active.ok
    ? pickUidPolicy(active.data, orgId) ??
      (orgId ? pickUidPolicy(active.data, null) : undefined)
    : undefined;
  const related = [
    ...matchUidPolicies(drafts.data, orgId),
    ...(pending.ok ? matchUidPolicies(pending.data, orgId) : []),
  ].filter((policy) => policy.id !== working?.id);
  const canCreate = canCreateUid(user);
  const canApprove = canApproveUid(user);
  const values = defaultUidPolicyValues(organization, live);
  const step = uidWorkflowIndex(working);
  const status = normalizeStatus(working?.status);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "uid.title")}
        description={
          organization
            ? t(locale, "uid.scopeOrg")
            : t(locale, "uid.scopeDefault")
        }
        newButton={
          canCreate
            ? { href: "/uid-policies/new", label: t(locale, "uid.newPolicy") }
            : undefined
        }
      />

      <section className="card space-y-4 p-5 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {organization ? t(locale, "common.organization") : t(locale, "app.allOrgs")}
          </p>
          <h2 className="mt-1 font-semibold text-ink">
            {organization ? (
              <BilingualName
                en={organization.legalNameEn}
                am={organization.legalNameAm}
                locale={locale}
              />
            ) : (
              t(locale, "uid.defaultScope")
            )}
          </h2>
        </div>
        <UidWorkflowRail locale={locale} current={step} />
      </section>

      {pending.ok ? null : <SectionFailure locale={locale} error={pending.error} />}
      {active.ok ? null : <SectionFailure locale={locale} error={active.error} />}

      {live && live.id !== working?.id ? (
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                {t(locale, "uid.liveTitle")}
              </p>
              <h2 className="mt-1 font-semibold text-ink">
                <BilingualName en={live.nameEn} am={live.nameAm} locale={locale} />
              </h2>
            </div>
            <StatusBadge status={live.status} locale={locale} />
          </div>
          <div className="mt-4">
            <PolicyFields locale={locale} policy={live} />
          </div>
        </section>
      ) : null}

      {working ? (
        <section className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                {t(locale, "uid.nextStep")}
              </p>
              <h2 className="mt-1 font-semibold text-ink">
                <BilingualName en={working.nameEn} am={working.nameAm} locale={locale} />
              </h2>
            </div>
            <StatusBadge status={working.status} locale={locale} />
          </div>
          <PolicyFields locale={locale} policy={working} />
          <div>
            <h3 className="mb-3 font-semibold">{t(locale, "uid.components")}</h3>
            <ol className="space-y-2 text-sm">
              {(working.components ?? []).map((component) => (
                <li
                  key={`${component.position}-${component.type}`}
                  className="flex justify-between gap-3 border-b border-hairline py-2"
                >
                  <span className="font-mono text-ink-soft">{component.position}</span>
                  <span className="flex-1">{component.type}</span>
                  <span className="font-mono text-muted">
                    {component.literalValue ??
                      component.sequenceKey ??
                      component.dateFormat ??
                      ""}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <UidPolicyActions
            locale={locale}
            policyId={working.id}
            status={working.status}
            canCreate={canCreate}
            canApprove={canApprove}
          />
          {status === "DRAFT" || status === "VALIDATED" || status === "" ? (
            <UidPreviewForm policyId={working.id} locale={locale} />
          ) : null}
        </section>
      ) : canCreate ? (
        <section className="space-y-4">
          <div>
            <h2 className="font-semibold text-ink">
              {organization ? t(locale, "uid.createOrg") : t(locale, "uid.createDefault")}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              {live ? t(locale, "uid.fromActive") : t(locale, "uid.noDraft")}
            </p>
          </div>
          <UidPolicyForm
            locale={locale}
            values={values}
            lockOrganization
            organizations={orgs}
            products={products}
            markingTypes={markingTypes}
          />
        </section>
      ) : (
        <p className="text-sm text-ink-soft">{t(locale, "uid.noDraft")}</p>
      )}

      {working && status === "ACTIVE" ? (
        <UidGeneratePanel
          locale={locale}
          organizationId={orgId}
          policyId={working.id}
        />
      ) : null}

      {related.length ? (
        <div>
          <h2 className="mb-3 font-semibold">{t(locale, "uid.related")}</h2>
          <DataGrid
            locale={locale}
            features={{ filters: true }}
            rowIds={related.map((policy) => policy.id)}
            viewHref="/uid-policies/{id}"
            editHref="/uid-policies/{id}"
            columns={[
              t(locale, "common.code"),
              t(locale, "common.name"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "uid.empty")}
            rows={related.map((policy) => [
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
            ])}
          />
        </div>
      ) : null}
    </div>
  );
}
