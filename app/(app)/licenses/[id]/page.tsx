import Link from "next/link";
import {
  renewLicenseAction,
  revokeLicenseAction,
  suspendLicenseAction,
} from "@/lib/actions/licenses";
import { getLicense } from "@/lib/api/licenses";
import { getOrganization } from "@/lib/api/organizations";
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
import { PageFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { issuedLicenseActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LicenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const license = await queryRecord((token) => getLicense(token, id));
  if (!license.ok) {
    return <PageFailure locale={locale} error={license.error} />;
  }

  const item = license.data;
  const organization = item.organizationId
    ? await queryRecord((token) => getOrganization(token, item.organizationId))
    : null;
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
                    <Link href={`/licenses/applications/${item.applicationId}`} className="ui-link font-mono">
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
            {actions.renew ? (
              <MutationForm
                locale={locale}
                action={renewLicenseAction.bind(null, id)}
                className={lifecycleFormClass}
              >
                <SubmitButton locale={locale} variant="ghost">
                  {t(locale, "licenses.startRenewal")}
                </SubmitButton>
              </MutationForm>
            ) : null}
            {actions.suspend ? (
              <WorkflowForm
                locale={locale}
                action={suspendLicenseAction.bind(null, id)}
                label={t(locale, "actions.suspend")}
                variant="danger"
                needsReason
              />
            ) : null}
            {actions.revoke ? (
              <WorkflowForm
                locale={locale}
                action={revokeLicenseAction.bind(null, id)}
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
