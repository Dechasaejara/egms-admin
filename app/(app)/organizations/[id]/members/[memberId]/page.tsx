import Link from "next/link";
import { notFound } from "next/navigation";
import {
  activateMemberAction,
  removeMemberAction,
} from "@/lib/actions/organizations";
import {
  getOrganization,
  listOrganizationMembers,
} from "@/lib/api/organizations";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OrganizationMemberPage({
  params,
}: {
  params: Promise<{ id: string; memberId: string }>;
}) {
  const [{ id, memberId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const organization = await queryRecord((token) => getOrganization(token, id));
  if (!organization.ok) {
    return <PageFailure locale={locale} error={organization.error} />;
  }

  const members = await query((token) => listOrganizationMembers(token, id));
  if (!members.ok) {
    return <PageFailure locale={locale} error={members.error} />;
  }

  const member = members.data.find((item) => item.id === memberId);
  if (!member) {
    notFound();
  }

  const org = organization.data;
  const displayName =
    [member.user?.firstName, member.user?.lastName].filter(Boolean).join(" ") ||
    member.user?.email ||
    member.userId;

  return (
    <>
      <PageHeader
        locale={locale}
        title={displayName}
        description={member.user?.email}
        status={member.status}
        breadcrumbLabels={{
          [id]: localizedLabel(locale, org.legalNameEn, org.legalNameAm, id.slice(0, 8)),
        }}
        meta={
          <>
            <Link href={`/organizations/${id}`} className="ui-link">
              <BilingualName
                en={org.legalNameEn}
                am={org.legalNameAm}
                locale={locale}
              />
            </Link>
            {member.roleCode ? (
              <span className="font-mono">{member.roleCode}</span>
            ) : null}
          </>
        }
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.user")} value={displayName} />
              <DetailField label={t(locale, "common.email")} value={member.user?.email} />
              <DetailField label={t(locale, "common.firstName")} value={member.user?.firstName} />
              <DetailField label={t(locale, "common.lastName")} value={member.user?.lastName} />
              <DetailField
                label={t(locale, "orgs.userId")}
                value={
                  member.userId ? (
                    <Link href={`/users/${member.userId}`} className="ui-link font-mono">
                      {member.userId}
                    </Link>
                  ) : undefined
                }
                mono={!member.userId}
              />
              <DetailField label={t(locale, "orgs.roleCode")} value={member.roleCode} mono />
              <DetailField
                label={t(locale, "common.organization")}
                value={
                  <Link href={`/organizations/${id}`} className="ui-link">
                    <BilingualName
                      en={org.legalNameEn}
                      am={org.legalNameAm}
                      locale={locale}
                    />
                  </Link>
                }
              />
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={member.status} locale={locale} />}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "orgs.member")}
            description={t(locale, "common.lifecycleHint")}
          >
            <MutationForm
              locale={locale}
              action={activateMemberAction.bind(null, id, memberId)}
              className={lifecycleFormClass}
            >
              <SubmitButton locale={locale} variant="ghost">
                {t(locale, "common.activate")}
              </SubmitButton>
            </MutationForm>
            <ConfirmForm
              locale={locale}
              action={removeMemberAction.bind(null, id, memberId)}
              className={lifecycleFormClass}
            >
              <Button type="submit" variant="danger" layout="full">
                {t(locale, "common.remove")}
              </Button>
            </ConfirmForm>
          </LifecycleAside>
        }
      />
    </>
  );
}
