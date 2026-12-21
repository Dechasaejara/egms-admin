import Link from "next/link";
import {
  activateMemberAction,
  removeMemberAction,
} from "@/lib/actions/organizations";
import type { OrganizationMemberDetailModel } from "@/features/organizations/load-organization-member-detail";
import { BilingualName } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function OrganizationMemberDetailView({
  locale,
  organizationId,
  memberId,
  model,
}: {
  locale: Locale;
  organizationId: string;
  memberId: string;
  model: OrganizationMemberDetailModel;
}) {
  const { org, member, canManage } = model;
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
          [organizationId]: localizedLabel(
            locale,
            org.legalNameEn,
            org.legalNameAm,
            organizationId.slice(0, 8),
          ),
        }}
        meta={
          <>
            <Link href={`/organizations/${organizationId}`} className="ui-link">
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
              <DetailField
                label={t(locale, "common.email")}
                value={member.user?.email}
              />
              <DetailField
                label={t(locale, "common.firstName")}
                value={member.user?.firstName}
              />
              <DetailField
                label={t(locale, "common.lastName")}
                value={member.user?.lastName}
              />
              <DetailField
                label={t(locale, "orgs.userId")}
                value={
                  member.userId ? (
                    <Link
                      href={`/users/${member.userId}`}
                      className="ui-link font-mono"
                    >
                      {member.userId}
                    </Link>
                  ) : undefined
                }
                mono={!member.userId}
              />
              <DetailField
                label={t(locale, "orgs.roleCode")}
                value={member.roleCode}
                mono
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={
                  <Link
                    href={`/organizations/${organizationId}`}
                    className="ui-link"
                  >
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
            {canManage ? (
              <>
                <MutationForm
                  locale={locale}
                  action={activateMemberAction.bind(
                    null,
                    organizationId,
                    memberId,
                  )}
                  className={lifecycleFormClass}
                >
                  <SubmitButton locale={locale} variant="ghost">
                    {t(locale, "common.activate")}
                  </SubmitButton>
                </MutationForm>
                <ConfirmForm
                  locale={locale}
                  action={removeMemberAction.bind(
                    null,
                    organizationId,
                    memberId,
                  )}
                  className={lifecycleFormClass}
                >
                  <Button type="submit" variant="danger" layout="full">
                    {t(locale, "common.remove")}
                  </Button>
                </ConfirmForm>
              </>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
