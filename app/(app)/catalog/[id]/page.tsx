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
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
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

  return (
    <div className="space-y-8">
      <PageHeader
        locale={locale}
        titleEn={product.data.nameEn}
        titleAm={product.data.nameAm}
        status={product.data.status}
      />

      <section className="card flex flex-wrap gap-4 p-5">
        {productActions(product.data.status).submit ? (
          <WorkflowForm locale={locale} action={submitProductAction.bind(null, id)} label={t(locale, "actions.submit")} variant="ghost" />
        ) : null}
        {productActions(product.data.status).approve ? (
          <WorkflowForm locale={locale} action={approveProductAction.bind(null, id)} label={t(locale, "actions.approve")} needsReason />
        ) : null}
        {productActions(product.data.status).reject ? (
          <WorkflowForm locale={locale} action={rejectProductAction.bind(null, id)} label={t(locale, "actions.reject")} variant="danger" needsReason />
        ) : null}
        {productActions(product.data.status).suspend ? (
          <WorkflowForm locale={locale} action={suspendProductAction.bind(null, id)} label={t(locale, "actions.suspend")} variant="danger" needsReason />
        ) : null}
        {productActions(product.data.status).discontinue ? (
          <WorkflowForm locale={locale} action={discontinueProductAction.bind(null, id)} label={t(locale, "actions.discontinue")} variant="danger" needsReason />
        ) : null}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "catalog.variants")}</h2>
        <ul className="mb-4 text-sm">
          {(product.data.variants ?? []).map((variant) => (
            <li key={variant.id} className="flex justify-between border-b border-hairline py-2">
              <BilingualName en={`${variant.nameEn} · ${variant.code}`} am={variant.nameAm} locale={locale} />
              <StatusBadge status={variant.status} />
            </li>
          ))}
        </ul>
        <MutationForm action={addVariantAction.bind(null, id)} locale={locale} className="grid gap-3">
          <Field label={t(locale, "common.code")}>
            <input className="field" name="code" required />
          </Field>
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
          <SubmitButton locale={locale} className="btn btn-ghost w-full sm:w-fit">
            {t(locale, "catalog.addVariant")}
          </SubmitButton>
        </MutationForm>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "catalog.packaging")}</h2>
        <ul className="mb-4 text-sm">
          {(product.data.packaging ?? []).map((pack) => (
            <li key={pack.id} className="border-b border-hairline py-2">
              {pack.level} · {pack.code}
            </li>
          ))}
        </ul>
        <MutationForm action={addPackagingAction.bind(null, id)} locale={locale} className="grid gap-3 sm:grid-cols-3">
          <Field label={t(locale, "catalog.packLevel")}>
            <select className="field" name="level" required>
              <option value="UNIT">{t(locale, "catalog.levelUnit")}</option>
              <option value="CARTON">{t(locale, "catalog.levelCarton")}</option>
              <option value="PALLET">{t(locale, "catalog.levelPallet")}</option>
            </select>
          </Field>
          <Field label={t(locale, "common.code")}>
            <input className="field" name="code" required />
          </Field>
          <Field label={t(locale, "catalog.unitsPerParent")}>
            <input className="field" name="unitsPerParent" type="number" />
          </Field>
          <SubmitButton locale={locale} className="btn btn-ghost w-full sm:col-span-3 sm:w-fit">
            {t(locale, "catalog.addPackaging")}
          </SubmitButton>
        </MutationForm>
      </section>
    </div>
  );
}
