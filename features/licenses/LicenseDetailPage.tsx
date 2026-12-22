import "server-only";

import Link from "next/link";
import {
  renewLicenseAction,
  revokeLicenseAction,
  suspendLicenseAction,
} from "@/features/licenses/actions";
import { getOrganization } from "@/lib/api/organizations";
import type { AuthUser, IssuedLicense, Organization } from "@/lib/api/types";
import {
  canApproveLicense,
  canCreateLicense,
  canReadLicense,
} from "@/lib/auth/permissions";
import { getLicenseForFeature } from "@/features/licenses/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@/components/ds-next";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate, titleCase } from "@/lib/format";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { issuedLicenseActions, normalizeStatus } from "@/features/workflows/workflow";

type LicenseDetailModel = {
  license: IssuedLicense;
  organization: QueryResult<Organization> | null;
  canCreate: boolean;
  canApprove: boolean;
};

function daysRemaining(expiresAt?: string) {
  if (!expiresAt) return null;
  const expires = new Date(expiresAt).getTime();
  if (Number.isNaN(expires)) return null;
  const diff = Math.ceil((expires - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
}

async function loadLicenseDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<LicenseDetailModel>> {
  if (!canReadLicense(actor)) return { kind: "forbidden" };

  const license = await queryRecord((token) => getLicenseForFeature(token, id));
  if (!license.ok) return { kind: "error", error: license.error };

  const organization = license.data.organizationId
    ? await queryRecord((token) => getOrganization(token, license.data.organizationId))
    : null;

  return {
    kind: "ok",
    data: {
      license: license.data,
      organization,
      canCreate: canCreateLicense(actor),
      canApprove: canApproveLicense(actor),
    },
  };
}

export async function LicenseDetailPage({
  locale,
  actor,
  licenseId,
}: {
  locale: Locale;
  actor: AuthUser;
  licenseId: string;
}) {
  const model = await loadLicenseDetailModel(actor, licenseId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { license: item, organization, canCreate, canApprove } = model.data;
  const actions = issuedLicenseActions(item.status);
  const entityCode = item.licenseNumber ?? licenseId.slice(0, 8);
  const typeLabel = item.licenseType
    ? licenseTypeLabel(locale, item.licenseType)
    : t(locale, "common.license");
  const remaining = daysRemaining(item.expiresAt);
  const active = normalizeStatus(item.status) === "ACTIVE";
  const validity =
    item.issuedAt || item.expiresAt
      ? `${formatDate(item.issuedAt, locale)} – ${formatDate(item.expiresAt, locale)}`
      : undefined;

  return (
    <>
      <DetailBreadcrumbBar
        backHref="/licenses"
        parentLabel={t(locale, "nav.licenses")}
        currentLabel={typeLabel}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="license"
        ariaLabel={t(locale, "common.entitySummary")}
        title={typeLabel}
        subtitle={
          organization?.ok ? (
            <Link href={`/organizations/${item.organizationId}`} className="ui-link">
              <BilingualName
                en={organization.data.legalNameEn}
                am={organization.data.legalNameAm}
                locale={locale}
              />
            </Link>
          ) : (
            <span className="font-mono">{item.organizationId.slice(0, 8)}</span>
          )
        }
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        meta={[
          {
            id: "number",
            label: t(locale, "common.licenseNo"),
            value: item.licenseNumber,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "licenses.licenseType"),
            value: typeLabel,
            icon: "license",
          },
          {
            id: "validity",
            label: t(locale, "common.validity"),
            value: validity,
            icon: "calendar",
          },
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: organization?.ok
              ? organization.data.organizationCode ??
                item.organizationId.slice(0, 8)
              : item.organizationId.slice(0, 8),
            icon: "org",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "days",
            label: t(locale, "common.daysRemaining"),
            value: remaining == null ? "—" : remaining,
            tone: "primary",
            icon: "calendar",
          },
          {
            id: "issued",
            label: t(locale, "common.issued"),
            value: formatDate(item.issuedAt, locale) || "—",
            tone: "blue",
            icon: "check",
          },
          {
            id: "expires",
            label: t(locale, "common.expires"),
            value: formatDate(item.expiresAt, locale) || "—",
            tone: "gold",
            icon: "alert",
          },
          {
            id: "application",
            label: t(locale, "licenses.applicationId"),
            value: item.applicationId ? item.applicationId.slice(0, 8) : "—",
            tone: "teal",
            icon: "audit",
            tabId: item.applicationId ? undefined : undefined,
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="license-overview"
            title={t(locale, "licenses.overviewTitle")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "licenses.overviewTitle")}
                  description={t(locale, "licenses.overviewHint")}
                  icon="license"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "licenses.licenseNumber")}
                      value={item.licenseNumber}
                      mono
                    />
                    <DetailField
                      icon="license"
                      label={t(locale, "licenses.licenseType")}
                      value={typeLabel}
                    />
                    <DetailField
                      icon="org"
                      label={t(locale, "common.organization")}
                      value={
                        organization?.ok ? (
                          <Link
                            href={`/organizations/${item.organizationId}`}
                            className="ui-link"
                          >
                            <BilingualName
                              en={organization.data.legalNameEn}
                              am={organization.data.legalNameAm}
                              locale={locale}
                            />
                          </Link>
                        ) : (
                          item.organizationId
                        )
                      }
                      mono={!organization?.ok}
                    />
                    <DetailField
                      icon="audit"
                      label={t(locale, "licenses.applicationId")}
                      value={
                        item.applicationId ? (
                          <Link
                            href={`/licenses/applications/${item.applicationId}`}
                            className="ui-link font-mono"
                          >
                            {item.applicationId.slice(0, 8)}
                          </Link>
                        ) : undefined
                      }
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "common.issued")}
                      value={formatDate(item.issuedAt, locale)}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "common.expires")}
                      value={formatDate(item.expiresAt, locale)}
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "licenses.lifecycle")}
                  description={t(locale, "licenses.lifecycleHint")}
                  steps={[
                    {
                      id: "issued",
                      label: t(locale, "common.issued"),
                      at: item.issuedAt,
                    },
                  ]}
                  status={item.status}
                  statusMessage={
                    <>
                      {t(locale, "licenses.statusCurrently")}{" "}
                      <strong>{titleCase(item.status ?? "")}</strong>
                    </>
                  }
                >
                  {actions.renew && canCreate ? (
                    <MutationForm
                      locale={locale}
                      action={renewLicenseAction.bind(null, licenseId)}
                      className={lifecycleFormClass}
                    >
                      <SubmitButton locale={locale} variant="ghost">
                        {t(locale, "licenses.startRenewal")}
                      </SubmitButton>
                    </MutationForm>
                  ) : null}
                  {actions.suspend && canApprove ? (
                    <WorkflowForm
                      locale={locale}
                      action={suspendLicenseAction.bind(null, licenseId)}
                      label={t(locale, "actions.suspend")}
                      variant="danger"
                      needsReason
                    />
                  ) : null}
                  {actions.revoke && canApprove ? (
                    <WorkflowForm
                      locale={locale}
                      action={revokeLicenseAction.bind(null, licenseId)}
                      label={t(locale, "actions.revoke")}
                      variant="danger"
                      needsReason
                    />
                  ) : null}
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}
