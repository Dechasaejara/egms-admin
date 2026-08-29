import { listOrganizations } from "@/lib/api/organizations";
import { listAllProducts } from "@/lib/platform-lists";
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
  const [products, organizations] = await Promise.all([
    query((token) => listAllProducts(token)),
    query((token) => listOrganizations(token)),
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
        newButton={{ href: "/catalog/new", label: t(locale, "catalog.register") }}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        rowIds={products.data.map((product) => product.id)}
        viewHref="/catalog/{id}"
        editHref="/catalog/{id}"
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
    </>
  );
}
