import Link from "next/link";
import {
  approveProductAction,
  discontinueProductAction,
  rejectProductAction,
  submitProductAction,
  suspendProductAction,
} from "@/features/catalog/actions";
import { AddPackagingForm } from "@/features/catalog/forms/AddPackagingForm";
import { AddVariantForm } from "@/features/catalog/forms/AddVariantForm";
import { ProductEditButton } from "@/features/catalog/forms/ProductEditButton";
import {
  canSubmitActiveVariants,
  loadProductDetailModel,
} from "@/features/catalog/api";
import type { AuthUser } from "@/lib/api/types";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { localizedLabel, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { packLevelLabel } from "@/lib/product-packaging";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { normalizeStatus } from "@/features/workflows/workflow";

export async function ProductDetailPage({
  locale,
  actor,
  productId,
}: {
  locale: Locale;
  actor: AuthUser;
  productId: string;
}) {
  const model = await loadProductDetailModel(productId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data.product;
  const organization = model.data.organization;
  const variants = item.variants ?? [];
  const packaging = item.packaging ?? [];
  const { actions, canApprove, canEditChildren, canSubmitDraftProduct } =
    model.data;
  const allowSubmit =
    actions.submit &&
    (canSubmitDraftProduct || canSubmitActiveVariants(item, actor));
  const title =
    locale === "am" ? item.nameAm || item.nameEn : item.nameEn || item.nameAm;
  const brand =
    item.brandNameEn || item.brandNameAm
      ? locale === "am"
        ? item.brandNameAm || item.brandNameEn
        : item.brandNameEn || item.brandNameAm
      : undefined;
  const primarySku = variants.find((variant) => variant.sku)?.sku;
  const entityCode = primarySku || item.manufacturerReference || productId.slice(0, 8);
  const active = normalizeStatus(item.status) === "ACTIVE";
  const exciseLabel =
    item.exciseRate != null
      ? `${item.exciseRate}%`
      : "—";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/catalog"
        parentLabel={t(locale, "nav.products")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="product"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName en={item.nameEn} am={item.nameAm} locale={locale} />
        }
        subtitle={
          organization?.ok ? (
            <Link href={`/organizations/${item.organizationId}`} className="ui-link">
              <BilingualName
                en={organization.data.legalNameEn}
                am={organization.data.legalNameAm}
                locale={locale}
              />
            </Link>
          ) : (
            brand
          )
        }
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        actions={
          canEditChildren ? (
            <ProductEditButton locale={locale} product={item} />
          ) : undefined
        }
        meta={[
          {
            id: "sku",
            label: t(locale, "common.skuCode"),
            value: primarySku || item.manufacturerReference,
            icon: "uid",
            mono: true,
          },
          {
            id: "excise",
            label: t(locale, "catalog.exciseRate"),
            value: exciseLabel,
            icon: "percent",
          },
          {
            id: "category",
            label: t(locale, "catalog.goodsCategory"),
            value: item.goodsCategory ? (
              <BilingualName
                en={item.goodsCategory.nameEn}
                am={item.goodsCategory.nameAm}
                locale={locale}
              />
            ) : undefined,
            icon: "ref",
          },
          {
            id: "brand",
            label: t(locale, "common.brand"),
            value: brand,
            icon: "product",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "excise",
            label: t(locale, "common.exciseTaxRate"),
            value: exciseLabel,
            tone: "primary",
            icon: "percent",
            tabId: "product-overview",
          },
          {
            id: "variants",
            label: t(locale, "catalog.variants"),
            value: variants.length,
            tone: "blue",
            icon: "product",
            tabId: "product-variants",
          },
          {
            id: "packaging",
            label: t(locale, "catalog.packaging"),
            value: packaging.length,
            tone: "gold",
            icon: "inventory",
            tabId: "product-packaging",
          },
          {
            id: "unit",
            label: t(locale, "catalog.primaryUnit"),
            value: item.primaryUnit
              ? localizedLabel(
                  locale,
                  item.primaryUnit.nameEn,
                  item.primaryUnit.nameAm,
                )
              : "—",
            tone: "teal",
            icon: "record",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="product-overview"
              title={t(locale, "catalog.overviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "catalog.overviewTitle")}
                    description={t(locale, "catalog.overviewHint")}
                    icon="product"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="product"
                        label={t(locale, "common.brand")}
                        value={
                          item.brandNameEn || item.brandNameAm ? (
                            <BilingualName
                              en={item.brandNameEn}
                              am={item.brandNameAm}
                              locale={locale}
                            />
                          ) : undefined
                        }
                      />
                      <DetailField
                        icon="org"
                        label={t(locale, "common.organization")}
                        value={
                          organization?.ok ? (
                            <Link
                              href={`/organizations/${item.organizationId}`}
                              className="ui-link"
                            >
                              <BilingualName
                                en={organization.data.legalNameEn}
                                am={organization.data.legalNameAm}
                                locale={locale}
                              />
                            </Link>
                          ) : (
                            item.organizationId
                          )
                        }
                        mono={!organization?.ok}
                      />
                      <DetailField
                        icon="ref"
                        label={t(locale, "catalog.goodsCategory")}
                        value={
                          item.goodsCategory ? (
                            <BilingualName
                              en={item.goodsCategory.nameEn}
                              am={item.goodsCategory.nameAm}
                              locale={locale}
                            />
                          ) : undefined
                        }
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "catalog.primaryUnit")}
                        value={
                          item.primaryUnit ? (
                            <BilingualName
                              en={item.primaryUnit.nameEn}
                              am={item.primaryUnit.nameAm}
                              locale={locale}
                            />
                          ) : undefined
                        }
                      />
                      <DetailField
                        icon="audit"
                        label={t(locale, "common.description")}
                        value={localizedLabel(
                          locale,
                          item.descriptionEn,
                          item.descriptionAm,
                        )}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "catalog.manufacturerReference")}
                        value={item.manufacturerReference}
                        mono
                      />
                      <DetailField
                        icon="percent"
                        label={t(locale, "catalog.exciseRate")}
                        value={
                          item.exciseRate != null
                            ? String(item.exciseRate)
                            : undefined
                        }
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "catalog.lifecycle")}
                    description={t(locale, "catalog.lifecycleHint")}
                    status={item.status}
                    statusMessage={
                      <>
                        {t(locale, "catalog.statusCurrently")}{" "}
                        <strong>{titleCase(item.status ?? "")}</strong>
                      </>
                    }
                  >
                    {allowSubmit ? (
                      <WorkflowForm
                        locale={locale}
                        action={submitProductAction.bind(null, productId)}
                        label={t(locale, "actions.submit")}
                        variant="ghost"
                      />
                    ) : null}
                    {actions.approve && canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={approveProductAction.bind(null, productId)}
                        label={t(locale, "actions.approve")}
                        reasonField={false}
                      />
                    ) : null}
                    {actions.reject && canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={rejectProductAction.bind(null, productId)}
                        label={t(locale, "actions.reject")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                    {actions.suspend && canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={suspendProductAction.bind(null, productId)}
                        label={t(locale, "actions.suspend")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                    {actions.discontinue && canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={discontinueProductAction.bind(null, productId)}
                        label={t(locale, "actions.discontinue")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="product-variants"
              title={t(locale, "catalog.variants")}
              tabIcon="product"
              recordsLabel={t(locale, "common.recordsShown", {
                count: String(variants.length),
              })}
            >
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-product-variants"
                viewHref={`/catalog/${productId}/variants/{id}`}
                columns={[
                  t(locale, "common.name"),
                  t(locale, "common.code"),
                  t(locale, "catalog.sku"),
                  t(locale, "common.status"),
                ]}
                rowIds={variants.map((variant) => variant.id)}
                rows={variants.map((variant) => [
                  <BilingualName
                    key={`${variant.id}-name`}
                    en={variant.nameEn}
                    am={variant.nameAm}
                    locale={locale}
                  />,
                  <span key={`${variant.id}-code`} className="font-mono">
                    {variant.code}
                  </span>,
                  variant.sku ? (
                    <span key={`${variant.id}-sku`} className="font-mono">
                      {variant.sku}
                    </span>
                  ) : (
                    "—"
                  ),
                  <StatusBadge
                    key={`${variant.id}-status`}
                    status={variant.status}
                    locale={locale}
                  />,
                ])}
                searchValues={variants.map((variant) =>
                  [
                    variant.nameEn,
                    variant.nameAm,
                    variant.code,
                    variant.sku,
                    variant.gtin,
                    variant.status,
                  ]
                    .filter(Boolean)
                    .join(" "),
                )}
                sortValues={variants.map((variant) => ({
                  name: variant.nameEn,
                  code: variant.code,
                  sku: variant.sku,
                  status: variant.status,
                }))}
                empty={t(locale, "catalog.emptyVariants")}
                create={
                  canEditChildren
                    ? {
                        label: t(locale, "catalog.addVariant"),
                        title: t(locale, "catalog.addVariant"),
                        form: (
                          <AddVariantForm locale={locale} productId={productId} />
                        ),
                      }
                    : undefined
                }
              />
            </DetailTabTableCard>

            <DetailTabTableCard
              id="product-packaging"
              title={t(locale, "catalog.packaging")}
              tabIcon="inventory"
              recordsLabel={t(locale, "common.recordsShown", {
                count: String(packaging.length),
              })}
            >
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-product-packaging"
                viewHref={`/catalog/${productId}/packaging/{id}`}
                columns={[
                  t(locale, "catalog.packagingLevel"),
                  t(locale, "common.code"),
                  t(locale, "catalog.unitsPerParent"),
                  t(locale, "common.status"),
                ]}
                rowIds={packaging.map((pack) => pack.id)}
                rows={packaging.map((pack) => [
                  packLevelLabel(locale, pack.level),
                  <span key={`${pack.id}-code`} className="font-mono">
                    {pack.code}
                  </span>,
                  pack.unitsPerParent != null ? String(pack.unitsPerParent) : "—",
                  pack.status ? (
                    <StatusBadge
                      key={`${pack.id}-status`}
                      status={pack.status}
                      locale={locale}
                    />
                  ) : (
                    "—"
                  ),
                ])}
                searchValues={packaging.map((pack) =>
                  [pack.level, pack.code, pack.unitsPerParent, pack.status]
                    .filter((value) => value != null && value !== "")
                    .join(" "),
                )}
                sortValues={packaging.map((pack) => ({
                  level: pack.level,
                  code: pack.code,
                  units: pack.unitsPerParent,
                  status: pack.status,
                }))}
                empty={t(locale, "catalog.emptyPackaging")}
                create={
                  canEditChildren
                    ? {
                        label: t(locale, "catalog.addPackaging"),
                        title: t(locale, "catalog.addPackaging"),
                        form: (
                          <AddPackagingForm
                            locale={locale}
                            productId={productId}
                          />
                        ),
                      }
                    : undefined
                }
              />
            </DetailTabTableCard>
          </>
        }
      />
    </>
  );
}
