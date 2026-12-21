import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { CreateProductForm } from "@/components/forms/CreateProductForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canCreateProduct, canReadProduct } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function NewProductPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
  if (!canReadProduct(user) || !canCreateProduct(user)) {
    return <ForbiddenState locale={locale} />;
  }
  const [categories, units, organizations] = await Promise.all([
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!categories.ok) {
    return <PageFailure locale={locale} error={categories.error} />;
  }
  if (!units.ok) {
    return <PageFailure locale={locale} error={units.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "catalog.register")}
        description={t(locale, "catalog.platformDescription")}
      />
      <PageListShell>
      <CreateProductForm
        locale={locale}
        organizations={organizations}
        categories={categories.data}
        units={units.data}
      />
      </PageListShell>
    </>
  );
}
