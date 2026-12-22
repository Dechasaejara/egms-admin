import Link from "next/link";
import { notFound } from "next/navigation";
import { removeRoleAction } from "@/features/users/actions";
import { listAdminRoles } from "@/lib/api/admin";
import type { AuthUser } from "@/lib/api/types";
import { getUser } from "@/features/users/api";
import { displayName, hasAdminSystem } from "@/lib/auth/permissions";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@/components/ds-next";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { assignedRoles } from "@/features/users/user-roles";

export async function UserRolePage({
  locale,
  actor,
  id,
  roleId,
}: {
  locale: Locale;
  actor: AuthUser;
  id: string;
  roleId: string;
}) {
  const admin = hasAdminSystem(actor);

  const [user, catalog] = await Promise.all([
    queryRecord((token) => getUser(token, id)),
    admin ? query((token) => listAdminRoles(token)) : Promise.resolve(null),
  ]);

  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }

  const role = assignedRoles(user.data, catalog?.ok ? catalog.data : []).find(
    (item) => item.id === roleId,
  );
  if (!role) {
    notFound();
  }

  const userName = displayName(user.data);

  return (
    <>
      <DetailBreadcrumbBar
        backHref={`/users/${id}`}
        parentLabel={userName}
        currentLabel={role.name}
        entityCode={role.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={role.name}
        subtitle={
          <Link href={`/users/${id}`} className="ui-link">
            {userName}
          </Link>
        }
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: role.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "user",
            label: t(locale, "common.user"),
            value: (
              <Link href={`/users/${id}`} className="ui-link">
                {userName}
              </Link>
            ),
            icon: "users",
          },
          {
            id: "email",
            label: t(locale, "common.email"),
            value: user.data.email,
            icon: "mail",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="user-role-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "users.roles")}
                  description={t(locale, "users.editRoleBody")}
                  icon="shield"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={role.code}
                      mono
                    />
                    <DetailField
                      label={t(locale, "common.name")}
                      value={role.name}
                    />
                    <DetailField
                      icon="users"
                      label={t(locale, "common.user")}
                      value={
                        <Link href={`/users/${id}`} className="ui-link">
                          {userName}
                        </Link>
                      }
                    />
                    <DetailField
                      icon="shield"
                      label={t(locale, "roles.rolesTitle")}
                      value={
                        <Link href={`/roles/${role.id}`} className="ui-link">
                          {role.name}
                        </Link>
                      }
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "users.roles")}
                  description={t(locale, "common.lifecycleHint")}
                >
                  <MutationForm
                    locale={locale}
                    action={removeRoleAction.bind(null, id, role.id)}
                    className={lifecycleFormClass}
                  >
                    <SubmitButton locale={locale} variant="danger">
                      {t(locale, "common.remove")}
                    </SubmitButton>
                  </MutationForm>
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}