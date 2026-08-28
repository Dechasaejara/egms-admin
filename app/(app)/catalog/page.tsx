import { listProducts } from "@/lib/api/products";
import { requireOrganizationPage } from "@/lib/dal";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function CatalogPage() {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization } = scoped;
  const products = await query((token) => listProducts(token, organization.id));
  if (!products.ok) {
    return <PageFailure locale={locale} error={products.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "catalog.title")}
        description={t(locale, "catalog.description", { name: organization.legalNameEn })}
        newButton={{ href: "/catalog/new", label: t(locale, "catalog.register") }}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        rowIds={products.data.map((product) => product.id)}
        viewHref="/catalog/{id}"
        editHref="/catalog/{id}"
        columns={[t(locale, "common.product"), t(locale, "common.brand"), t(locale, "common.status")]}
        empty={t(locale, "catalog.empty")}
        rows={products.data.map((product) => [
          <BilingualName key={product.id} en={product.nameEn} am={product.nameAm} locale={locale} />,
          <BilingualName key={`${product.id}-b`} en={product.brandNameEn} am={product.brandNameAm} locale={locale} />,
          <StatusBadge key={`${product.id}-s`} status={product.status} />,
        ])}
      />
    </div>
  );
}
