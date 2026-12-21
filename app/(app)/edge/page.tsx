import Link from "next/link";
import { EdgeFleetTabContent } from "@/components/devices/EdgeFleetTabContent";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, SectionFailure } from "@/components/ui/QueryState";
import {
  canReadFactoryDevice,
  needsOrganizationScopePicker,
} from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function EdgePage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(true),
  ]);
  const { user } = session;
  if (!canReadFactoryDevice(user)) return <ForbiddenState locale={locale} />;

  const showOrganizationFilter = needsOrganizationScopePicker(user);
  const organizationId = await resolveOrganizationScope(
    showOrganizationFilter ? params.organizationId : undefined,
  );
  const organizations = showOrganizationFilter
    ? await query((token) => listOrganizationsForScopePicker(token))
    : null;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.edgeTitle")}
        description={t(locale, "ops.edgeBody")}
        actions={
          showOrganizationFilter && organizations ? (
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationId}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          ) : undefined
        }
      />
      <PageListShell>
        <p className="list-page-note">
          {t(locale, "ops.edgePrintersHint")}{" "}
          <Link href="/devices" className="ui-link">
            {t(locale, "nav.factoryMonitor")}
          </Link>
        </p>
        <EdgeFleetTabContent
          locale={locale}
          user={user}
          organizationId={organizationId ?? undefined}
        />
      </PageListShell>
    </>
  );
}
