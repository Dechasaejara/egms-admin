import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { getGoodsCategories, getUnitsOfMeasure } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllProducts } from "@/lib/platform-lists";
import { CreateProductForm } from "@/components/forms/CreateProductForm";
import { EditProductForm } from "@/components/forms/EditProductForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t } from "@/lib/i18n";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import {
  canCreateProduct,
  canReadProduct,
  canUpdateProduct,
} from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadProduct(user)) {
    return <ForbiddenState locale={locale} />;
  }
  const allowCreate = canCreateProduct(user);
  const allowUpdate = canUpdateProduct(user);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const [products, organizations, categories, units] = await Promise.all([
    query((token) => listAllProducts(token, organizationId)),
    query((token) => listOrganizationsForScopePicker(token)),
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
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-products"
          create={
            allowCreate && categories.ok && units.ok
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
          edit={
            allowUpdate
              ? {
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
                }
              : undefined
          }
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
      </PageListShell>
    </>
  );
}
