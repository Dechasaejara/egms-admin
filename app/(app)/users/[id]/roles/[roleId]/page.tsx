import Link from "next/link";
import { notFound } from "next/navigation";
import { removeRoleAction } from "@/lib/actions/users";
import { listAdminRoles } from "@/lib/api/admin";
import { getUser } from "@/lib/api/users";
import { hasAdminSystem } from "@/lib/auth/permissions";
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
import { displayName } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { assignedRoles } from "@/lib/user-roles";

export default async function UserRolePage({
  params,
}: {
  params: Promise<{ id: string; roleId: string }>;
}) {
  const [{ id, roleId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user: actor } = session;
      const admin = hasAdminSystem(actor);
    const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }

  const catalog = admin ? await query((token) => listAdminRoles(token)) : null;
  const role = assignedRoles(user.data, catalog?.ok ? catalog.data : []).find(
    (item) => item.id === roleId,
  );
  if (!role) {
    notFound();
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={role.name}
        description={user.data.email}
        breadcrumbLabels={{
          [id]: displayName(user.data),
        }}
        meta={<span className="font-mono">{role.code}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.code")} value={role.code} mono />
              <DetailField label={t(locale, "common.name")} value={role.name} />
              <DetailField
                label={t(locale, "common.user")}
                value={
                  <Link href={`/users/${id}`} className="ui-link">
                    {displayName(user.data)}
                  </Link>
                }
              />
              <DetailField
                label={t(locale, "admin.rolesTitle")}
                value={
                  <Link href={`/roles/${role.id}`} className="ui-link">
                    {role.name}
                  </Link>
                }
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside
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
          </LifecycleAside>
        }
      />
    </>
  );
}
