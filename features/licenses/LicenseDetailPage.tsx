import "server-only";

import Link from "next/link";
import {
  renewLicenseAction,
  revokeLicenseAction,
  suspendLicenseAction,
} from "@/lib/actions/licenses";
import { getOrganization } from "@/lib/api/organizations";
import type { AuthUser, IssuedLicense, Organization } from "@/lib/api/types";
import {
  canApproveLicense,
  canCreateLicense,
  canReadLicense,
} from "@/lib/auth/permissions";
import { getLicenseForFeature } from "@/features/licenses/api";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import { issuedLicenseActions } from "@/lib/workflow";

type LicenseDetailModel = {
  license: IssuedLicense;
  organization: QueryResult<Organization> | null;
  canCreate: boolean;
  canApprove: boolean;
};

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

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.licenseNumber ?? t(locale, "common.license")}
        description={
          item.licenseType ? licenseTypeLabel(locale, item.licenseType) : undefined
        }
        status={item.status}
        meta={
          <>
            {organization?.ok ? (
              <Link href={`/organizations/${item.organizationId}`} className="ui-link">
                <BilingualName
                  en={organization.data.legalNameEn}
                  am={organization.data.legalNameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              <span className="font-mono">{item.organizationId.slice(0, 8)}</span>
            )}
            <span>
              {t(locale, "common.issued")} {formatDate(item.issuedAt, locale)}
            </span>
            <span>
              {t(locale, "common.expires")} {formatDate(item.expiresAt, locale)}
            </span>
          </>
        }
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "licenses.licenseNumber")}
                value={item.licenseNumber}
                mono
              />
              <DetailField
                label={t(locale, "licenses.licenseType")}
                value={
                  item.licenseType ? licenseTypeLabel(locale, item.licenseType) : undefined
                }
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={
                  organization?.ok ? (
                    <Link href={`/organizations/${item.organizationId}`} className="ui-link">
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
                label={t(locale, "common.issued")}
                value={formatDate(item.issuedAt, locale)}
              />
              <DetailField
                label={t(locale, "common.expires")}
                value={formatDate(item.expiresAt, locale)}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "licenses.lifecycle")}
            description={t(locale, "common.lifecycleHint")}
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
          </LifecycleAside>
        }
      />
    </>
  );
}
