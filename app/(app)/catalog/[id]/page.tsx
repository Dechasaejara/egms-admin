import Link from "next/link";
import {
  addPackagingAction,
  addVariantAction,
  approveProductAction,
  discontinueProductAction,
  rejectProductAction,
  submitProductAction,
  suspendProductAction,
} from "@/lib/actions/products";
import { getProduct } from "@/lib/api/products";
import { getOrganization } from "@/lib/api/organizations";
import { BilingualField, BilingualName, Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { packLevelLabel, packagingLevelOptions } from "@/lib/product-packaging";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import {
  canApproveProduct,
  canCreateProduct,
  canReadProduct,
  canUpdateProduct,
} from "@/lib/auth/permissions";
import { productActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadProduct(user)) {
    return <ForbiddenState locale={locale} />;
  }
      const product = await queryRecord((token) => getProduct(token, id));
  if (!product.ok) {
    return <PageFailure locale={locale} error={product.error} />;
  }

  const item = product.data;
  const organization = item.organizationId
    ? await queryRecord((token) => getOrganization(token, item.organizationId))
    : null;
  const variants = item.variants ?? [];
  const productStatus = (item.status ?? "").toUpperCase();
  const hasDraftVariants = variants.some(
    (variant) => (variant.status ?? "").toUpperCase() === "DRAFT",
  );
  const hasPendingVariants = variants.some(
    (variant) => (variant.status ?? "").toUpperCase() === "PENDING_APPROVAL",
  );
  const actions = productActions(item.status, { hasDraftVariants, hasPendingVariants });
  const packaging = item.packaging ?? [];
  const canApprove = canApproveProduct(user);
  const canEditChildren = canUpdateProduct(user);
  const canSubmitDraftProduct = canCreateProduct(user);
  const canSubmitActiveVariants =
    productStatus === "ACTIVE" && hasDraftVariants && canEditChildren;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={item.nameEn}
        titleAm={item.nameAm}
        status={item.status}
        meta={
          item.brandNameEn || item.brandNameAm ? (
            <BilingualName
              en={item.brandNameEn}
              am={item.brandNameAm}
              locale={locale}
            />
          ) : undefined
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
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
                  label={t(locale, "common.organization")}
                  value={
                    organization?.ok ? (
                      <Link href={`/organizations/${item.organizationId}`} className="ui-link">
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
                  label={t(locale, "common.description")}
                  value={localizedLabel(locale, item.descriptionEn, item.descriptionAm)}
                />
                <DetailField
                  label={t(locale, "catalog.manufacturerReference")}
                  value={item.manufacturerReference}
                  mono
                />
                <DetailField
                  label={t(locale, "catalog.exciseRate")}
                  value={
                    item.exciseRate != null ? String(item.exciseRate) : undefined
                  }
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel title={t(locale, "catalog.variants")}>
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-product-variants"
                viewHref={`/catalog/${id}/variants/{id}`}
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
                  [variant.nameEn, variant.nameAm, variant.code, variant.sku, variant.gtin, variant.status]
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
                          <MutationForm
                            action={addVariantAction.bind(null, id)}
                            locale={locale}
                            className="page-form-grid"
                          >
                            <Field label={t(locale, "common.code")}>
                              <input className="field" name="code" required />
                            </Field>
                            <div className="page-form-grid-span-2">
                              <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
                            </div>
                            <SubmitButton locale={locale} variant="ghost" className="page-form-grid-span-2 sm:w-fit">
                              {t(locale, "catalog.addVariant")}
                            </SubmitButton>
                          </MutationForm>
                        ),
                      }
                    : undefined
                }
              />
            </DetailPanel>

            <DetailPanel title={t(locale, "catalog.packaging")}>
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-product-packaging"
                viewHref={`/catalog/${id}/packaging/{id}`}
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
                    <StatusBadge key={`${pack.id}-status`} status={pack.status} locale={locale} />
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
                          <MutationForm
                            action={addPackagingAction.bind(null, id)}
                            locale={locale}
                            className="page-form-grid"
                          >
                            <DropdownField
                              label={t(locale, "catalog.packLevel")}
                              locale={locale}
                              name="level"
                              required
                              defaultValue="UNIT"
                              options={packagingLevelOptions(locale)}
                            />
                            <Field label={t(locale, "common.code")}>
                              <input className="field" name="code" required />
                            </Field>
                            <Field label={t(locale, "catalog.unitsPerParent")}>
                              <input className="field" name="unitsPerParent" type="number" />
                            </Field>
                            <SubmitButton locale={locale} variant="ghost" className="page-form-grid-span-2 sm:w-fit">
                              {t(locale, "catalog.addPackaging")}
                            </SubmitButton>
                          </MutationForm>
                        ),
                      }
                    : undefined
                }
              />
            </DetailPanel>
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "catalog.lifecycle")}
            description={t(locale, "common.lifecycleHint")}
          >
                {actions.submit && (canSubmitDraftProduct || canSubmitActiveVariants) ? (
                  <WorkflowForm
                    locale={locale}
                    action={submitProductAction.bind(null, id)}
                    label={t(locale, "actions.submit")}
                    variant="ghost"
                  />
                ) : null}
                {actions.approve && canApprove ? (
                  <WorkflowForm
                    locale={locale}
                    action={approveProductAction.bind(null, id)}
                    label={t(locale, "actions.approve")}
                    needsReason
                  />
                ) : null}
                {actions.reject && canApprove ? (
                  <WorkflowForm
                    locale={locale}
                    action={rejectProductAction.bind(null, id)}
                    label={t(locale, "actions.reject")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {actions.suspend && canApprove ? (
                  <WorkflowForm
                    locale={locale}
                    action={suspendProductAction.bind(null, id)}
                    label={t(locale, "actions.suspend")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {actions.discontinue && canApprove ? (
                  <WorkflowForm
                    locale={locale}
                    action={discontinueProductAction.bind(null, id)}
                    label={t(locale, "actions.discontinue")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
