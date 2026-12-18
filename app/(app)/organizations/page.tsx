import { OrganizationsListView } from "@/components/organizations/OrganizationsListView";
import { PageFailure } from "@/components/ui/QueryState";
import { getRegions } from "@/lib/api/reference";
import { listOrganizationsPage, getOrganizationTypes } from "@/lib/api/organizations";
import { isPlatformAdmin } from "@/lib/auth/permissions";
import { parseOrganizationListStatus } from "@/lib/organizations-list";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { query, queryPublic } from "@/lib/query";

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  const canRegisterOrganization = isPlatformAdmin(user);
  const search = params.q?.trim() || undefined;
  const status = parseOrganizationListStatus(params.status);
  const pagination = parseListPagination(params);
  const [organizations, regions, organizationTypes] = await Promise.all([
    query((token) =>
      listOrganizationsPage(token, {
        search,
        status,
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    queryPublic(() => getRegions()),
    queryPublic(() => getOrganizationTypes()),
  ]);
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  const rows = organizations.data.data;
  const serverPagination = toServerPagination(
    organizations.data.pageInfo,
    pagination.pageSize,
  );

  return (
    <OrganizationsListView
      locale={locale}
      rows={rows}
      serverPagination={serverPagination}
      search={search}
      status={status}
      canRegisterOrganization={canRegisterOrganization}
      regions={regions}
      organizationTypes={organizationTypes}
    />
  );
}
