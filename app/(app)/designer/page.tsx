import { getGoodsCategories } from "@/lib/api/reference";
import { getStampBatch, listStamps } from "@/lib/api/stamps";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllProducts } from "@/lib/platform-lists";
import { CapDesigner } from "@/components/designer/CapDesigner";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import {
  capDesignFromRegistry,
  resolveDesignerGoodsCategory,
  resolveDesignerProduct,
  resolveDesignerStamp,
} from "@/lib/cap-designer/registry";
import { t } from "@/lib/i18n";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function DesignerPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; productId?: string }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const { productId } = params;

  const [organizations, productsResult, stampsResult, categoriesResult] = await Promise.all([
    query((token) => listOrganizationsForScopePicker(token)),
    organizationId
      ? query((token) => listAllProducts(token, organizationId))
      : Promise.resolve(null),
    organizationId
      ? query((token) => listStamps(token, organizationId))
      : Promise.resolve(null),
    query((token) => getGoodsCategories(token)),
  ]);

  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  const org = organizationId
    ? organizations.data.find((item) => item.id === organizationId)
    : undefined;
  const products = productsResult && productsResult.ok ? productsResult.data : [];
  const product = resolveDesignerProduct(products, productId);
  const stamps = stampsResult && stampsResult.ok ? stampsResult.data : [];
  const stamp = organizationId ? resolveDesignerStamp(stamps, product?.id) : undefined;

  const batchResult = stamp?.batchId
    ? await query((token) => getStampBatch(token, stamp.batchId!))
    : null;

  const goodsCategories = categoriesResult.ok ? categoriesResult.data : [];
  const goodsCategory = resolveDesignerGoodsCategory(goodsCategories, undefined, product);

  const { design: initialDesign, context } = capDesignFromRegistry(
    locale,
    org,
    product,
    stamp,
    batchResult?.ok ? batchResult.data : undefined,
    goodsCategory,
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "designer.title")}
        description={t(locale, "designer.description")}
      />
      <PageListShell>
      {!organizationId ? (
        <PageEmptyState>{t(locale, "designer.selectOrgHint")}</PageEmptyState>
      ) : null}
      {productsResult && !productsResult.ok ? (
        <SectionFailure locale={locale} error={productsResult.error} />
      ) : null}
      {stampsResult && !stampsResult.ok ? (
        <SectionFailure locale={locale} error={stampsResult.error} />
      ) : null}
      {categoriesResult && !categoriesResult.ok ? (
        <SectionFailure locale={locale} error={categoriesResult.error} />
      ) : null}

      <CapDesigner
          key={`${organizationId ?? "all"}-${product?.id ?? "default"}-${stamp?.id ?? "stamp"}`}
          locale={locale}
          initialDesign={initialDesign}
          registryContext={context}
          organizationSelected={Boolean(organizationId)}
          organizations={organizations.data}
          organizationId={organizationId ?? ""}
          products={products}
          productId={product?.id ?? productId ?? ""}
      />
    </PageListShell>
    </>
  );
}
