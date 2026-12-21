import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/api/products";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductVariantPage({
  params,
}: {
  params: Promise<{ id: string; variantId: string }>;
}) {
  const [{ id, variantId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const product = await queryRecord((token) => getProduct(token, id));
  if (!product.ok) {
    return <PageFailure locale={locale} error={product.error} />;
  }

  const variant = (product.data.variants ?? []).find((item) => item.id === variantId);
  if (!variant) {
    notFound();
  }

  const item = product.data;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={variant.nameEn}
        titleAm={variant.nameAm}
        status={variant.status}
        breadcrumbLabels={{
          [id]: localizedLabel(locale, item.nameEn, item.nameAm, id.slice(0, 8)),
        }}
        meta={
          <>
            <Link href={`/catalog/${id}`} className="ui-link">
              <BilingualName en={item.nameEn} am={item.nameAm} locale={locale} />
            </Link>
            <span className="font-mono">{variant.code}</span>
          </>
        }
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.name")}
                value={
                  <BilingualName en={variant.nameEn} am={variant.nameAm} locale={locale} />
                }
              />
              <DetailField label={t(locale, "common.code")} value={variant.code} mono />
              <DetailField label={t(locale, "catalog.sku")} value={variant.sku} mono />
              <DetailField label={t(locale, "catalog.gtin")} value={variant.gtin} mono />
              <DetailField
                label={t(locale, "catalog.volume")}
                value={variant.volume != null ? String(variant.volume) : undefined}
              />
              <DetailField label={t(locale, "catalog.primaryUnit")} value={variant.unitId} mono />
              <DetailField
                label={t(locale, "common.product")}
                value={
                  <Link href={`/catalog/${id}`} className="ui-link">
                    <BilingualName en={item.nameEn} am={item.nameAm} locale={locale} />
                  </Link>
                }
              />
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={variant.status} locale={locale} />}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
