import Link from "next/link";
import {
  activateMemberAction,
  removeMemberAction,
} from "@/features/organizations/actions";
import type { OrganizationMemberDetailModel } from "@/features/organizations/load-organization-member-detail";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@/components/ds-next";
import { BilingualName } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const orgTitle = localizedLabel(
    locale,
    org.legalNameEn,
    org.legalNameAm,
    organizationId.slice(0, 8),
  );
  const entityCode = member.roleCode ?? member.userId.slice(0, 8);
  const memberActive = normalizeStatus(member.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        backHref={`/organizations/${organizationId}`}
        parentLabel={orgTitle}
        currentLabel={displayName}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="users"
        ariaLabel={t(locale, "common.entitySummary")}
        title={displayName}
        subtitle={
          <Link href={`/organizations/${organizationId}`} className="ui-link">
            <BilingualName
              en={org.legalNameEn}
              am={org.legalNameAm}
              locale={locale}
            />
          </Link>
        }
        verified={memberActive}
        verifiedLabel={t(locale, "common.verified")}
        status={member.status}
        meta={[
          {
            id: "email",
            label: t(locale, "common.email"),
            value: member.user?.email,
            icon: "mail",
          },
          {
            id: "role",
            label: t(locale, "orgs.roleCode"),
            value: member.roleCode,
            icon: "shield",
            mono: true,
          },
          {
            id: "user",
            label: t(locale, "orgs.userId"),
            value: member.userId ? (
              <Link href={`/users/${member.userId}`} className="ui-link font-mono">
                {member.userId}
              </Link>
            ) : undefined,
            icon: "uid",
            mono: true,
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="member-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.profile")}
                  description={t(locale, "orgs.membersHint")}
                  icon="users"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="users"
                      label={t(locale, "common.user")}
                      value={displayName}
                    />
                    <DetailField
                      icon="mail"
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
                      icon="uid"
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
                      icon="shield"
                      label={t(locale, "orgs.roleCode")}
                      value={member.roleCode}
                      mono
                    />
                    <DetailField
                      icon="org"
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
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "orgs.member")}
                  description={t(locale, "common.lifecycleHint")}
                  status={member.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{titleCase(member.status ?? "")}</strong>
                    </>
                  }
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
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}