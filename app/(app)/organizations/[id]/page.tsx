import { OrganizationDetailView } from "@/components/organizations/OrganizationDetailView";
import { PageFailure } from "@/components/ui/QueryState";
import { listFacilities } from "@/lib/api/facilities";
import {
  listLicenseApplications,
  listLicenses,
} from "@/lib/api/licenses";
import {
  getOrganization,
  listAssignableMemberRoles,
  listOrganizationMembers,
} from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { query, queryRecord } from "@/lib/query";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const organization = await queryRecord((token) => getOrganization(token, id));
  if (!organization.ok) {
    return <PageFailure locale={locale} error={organization.error} />;
  }

  const [members, assignableRoles, facilities, products, applications, licenses] =
    await Promise.all([
      query((token) => listOrganizationMembers(token, id)),
      query((token) => listAssignableMemberRoles(token, id)),
      query((token) => listFacilities(token, id)),
      query((token) => listProducts(token, id)),
      query((token) => listLicenseApplications(token, id)),
      query((token) => listLicenses(token, id)),
    ]);

  return (
    <OrganizationDetailView
      locale={locale}
      org={organization.data}
      members={members}
      assignableRoles={assignableRoles}
      facilities={facilities}
      products={products}
      applications={applications}
      licenses={licenses}
    />
  );
}
