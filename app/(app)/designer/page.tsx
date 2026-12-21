import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CapDesignerStudio } from "@/components/designer/CapDesignerStudio";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageFailure } from "@/components/ui/QueryState";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DesignerPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    productId?: string;
    productVariantId?: string;
    stampId?: string;
  }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);

  const organizations = await query((token) => listOrganizationsForScopePicker(token));
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  return (
    <PageListShell>
      <CapDesignerStudio
        locale={locale}
        organizations={organizations.data}
        initialParams={params}
      />
    </PageListShell>
  );
}