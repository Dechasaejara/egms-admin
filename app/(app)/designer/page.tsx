import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CapDesignerStudio } from "@/components/designer/CapDesignerStudio";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageFailure } from "@/components/ui/QueryState";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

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