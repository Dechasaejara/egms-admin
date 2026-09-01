import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import { listAllProducts } from "@/lib/platform-lists";
import { CreateProductForm } from "@/components/forms/CreateProductForm";
import { EditProductForm } from "@/components/forms/EditProductForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function CatalogPage() {
  const locale = await getLocale();
  const [products, organizations, categories, units] = await Promise.all([
    query((token) => listAllProducts(token)),
    query((token) => listOrganizations(token)),
    query((token) => getGoodsCategories(token)),
    query((token) => getUnitsOfMeasure(token)),
  ]);
  if (!products.ok) {
    return <PageFailure locale={locale} error={products.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "catalog.title")}
        description={t(locale, "catalog.platformDescription")}
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true, selection: true }}
          exportFilename="egms-products"
          create={
            categories.ok && units.ok
              ? {
                  label: t(locale, "catalog.register"),
                  title: t(locale, "catalog.register"),
                  description: t(locale, "catalog.platformDescription"),
                  form: (
                    <CreateProductForm
                      locale={locale}
                      organizations={organizations}
                      categories={categories.data}
                      units={units.data}
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "catalog.editTitle"),
            description: t(locale, "catalog.editBody"),
            forms: Object.fromEntries(
              products.data.map((product) => [
                product.id,
                <EditProductForm
                  key={product.id}
                  locale={locale}
                  product={product}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={products.data.map((product) => product.id)}
          viewHref="/catalog/{id}"
          searchValues={products.data.map((product) => {
            const org = orgById.get(product.organizationId);
            return [
              product.nameEn,
              product.nameAm,
              product.brandNameEn,
              product.brandNameAm,
              product.status,
              org?.legalNameEn,
              org?.legalNameAm,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          columns={[
            t(locale, "common.product"),
            t(locale, "common.organization"),
            t(locale, "common.brand"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "catalog.empty")}
          rows={products.data.map((product) => {
            const org = orgById.get(product.organizationId);
            return [
              <BilingualName
                key={product.id}
                en={product.nameEn}
                am={product.nameAm}
                locale={locale}
              />,
              <BilingualName
                key={`${product.id}-o`}
                en={org?.legalNameEn ?? product.organizationId}
                am={org?.legalNameAm}
                locale={locale}
              />,
              <BilingualName
                key={`${product.id}-b`}
                en={product.brandNameEn}
                am={product.brandNameAm}
                locale={locale}
              />,
              <StatusBadge key={`${product.id}-s`} status={product.status} locale={locale} />,
            ];
          })}
        />
      </div>
    </>
  );
}
