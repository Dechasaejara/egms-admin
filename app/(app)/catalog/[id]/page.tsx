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
import { BilingualField, BilingualName, Field } from "@/components/ui/Bilingual";
import {
  DetailLayout,
  DetailPanel,
  DetailSubpanel,
  DetailSummary,
  RecordList,
  RecordRow,
  WorkflowStack,
} from "@/components/ui/DetailLayout";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageStat } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { productActions } from "@/lib/workflow";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const product = await queryRecord((token) => getProduct(token, id));
  if (!product.ok) {
    return <PageFailure locale={locale} error={product.error} />;
  }

  const item = product.data;
  const actions = productActions(item.status);

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={item.nameEn}
        titleAm={item.nameAm}
        status={item.status}
      />

      <DetailSummary>
        <PageStat
          label={t(locale, "common.brand")}
          value={
            item.brandNameEn || item.brandNameAm ? (
              <BilingualName
                en={item.brandNameEn}
                am={item.brandNameAm}
                locale={locale}
              />
            ) : (
              "—"
            )
          }
        />
        <PageStat label={t(locale, "common.descriptionEn")} value={item.descriptionEn ?? "—"} />
        <PageStat label={t(locale, "common.descriptionAm")} value={item.descriptionAm ?? "—"} />
      </DetailSummary>

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "catalog.variants")}>
              {(item.variants ?? []).length ? (
                <RecordList>
                  {(item.variants ?? []).map((variant) => (
                    <RecordRow
                      key={variant.id}
                      title={
                        <BilingualName
                          en={`${variant.nameEn} · ${variant.code}`}
                          am={variant.nameAm}
                          locale={locale}
                        />
                      }
                      meta={<StatusBadge status={variant.status} locale={locale} />}
                    />
                  ))}
                </RecordList>
              ) : (
                <p className="detail-empty">{t(locale, "catalog.variants")}</p>
              )}
              <DetailSubpanel title={t(locale, "catalog.addVariant")}>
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
              </DetailSubpanel>
            </DetailPanel>

            <DetailPanel title={t(locale, "catalog.packaging")}>
              {(item.packaging ?? []).length ? (
                <RecordList>
                  {(item.packaging ?? []).map((pack) => (
                    <RecordRow key={pack.id} title={`${pack.level} · ${pack.code}`} />
                  ))}
                </RecordList>
              ) : (
                <p className="detail-empty">{t(locale, "catalog.packaging")}</p>
              )}
              <DetailSubpanel title={t(locale, "catalog.addPackaging")}>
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
                    searchable={false}
                    clearable={false}
                    defaultValue="UNIT"
                    options={[
                      { value: "UNIT", label: t(locale, "catalog.levelUnit") },
                      { value: "CARTON", label: t(locale, "catalog.levelCarton") },
                      { value: "PALLET", label: t(locale, "catalog.levelPallet") },
                    ]}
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
              </DetailSubpanel>
            </DetailPanel>
          </>
        }
        aside={
          <DetailPanel title={t(locale, "orgs.lifecycle")} className="detail-panel-aside">
            <WorkflowStack>
              {actions.submit ? (
                <WorkflowForm
                  locale={locale}
                  action={submitProductAction.bind(null, id)}
                  label={t(locale, "actions.submit")}
                  variant="ghost"
                />
              ) : null}
              {actions.approve ? (
                <WorkflowForm
                  locale={locale}
                  action={approveProductAction.bind(null, id)}
                  label={t(locale, "actions.approve")}
                  needsReason
                />
              ) : null}
              {actions.reject ? (
                <WorkflowForm
                  locale={locale}
                  action={rejectProductAction.bind(null, id)}
                  label={t(locale, "actions.reject")}
                  variant="danger"
                  needsReason
                />
              ) : null}
              {actions.suspend ? (
                <WorkflowForm
                  locale={locale}
                  action={suspendProductAction.bind(null, id)}
                  label={t(locale, "actions.suspend")}
                  variant="danger"
                  needsReason
                />
              ) : null}
              {actions.discontinue ? (
                <WorkflowForm
                  locale={locale}
                  action={discontinueProductAction.bind(null, id)}
                  label={t(locale, "actions.discontinue")}
                  variant="danger"
                  needsReason
                />
              ) : null}
            </WorkflowStack>
          </DetailPanel>
        }
      />
    </>
  );
}
