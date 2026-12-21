import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProductVariantModel } from "@/features/catalog/load-product-child";
import type { AuthUser } from "@/lib/api/types";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export async function ProductVariantPage({
  locale,
  actor,
  productId,
  variantId,
}: {
  locale: Locale;
  actor: AuthUser;
  productId: string;
  variantId: string;
}) {
  const model = await loadProductVariantModel(productId, variantId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  if (!model.data) notFound();

  const { product, variant } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={variant.nameEn}
        titleAm={variant.nameAm}
        status={variant.status}
        breadcrumbLabels={{
          [productId]: localizedLabel(
            locale,
            product.nameEn,
            product.nameAm,
            productId.slice(0, 8),
          ),
        }}
        meta={
          <>
            <Link href={`/catalog/${productId}`} className="ui-link">
              <BilingualName
                en={product.nameEn}
                am={product.nameAm}
                locale={locale}
              />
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
                  <BilingualName
                    en={variant.nameEn}
                    am={variant.nameAm}
                    locale={locale}
                  />
                }
              />
              <DetailField label={t(locale, "common.code")} value={variant.code} mono />
              <DetailField label={t(locale, "catalog.sku")} value={variant.sku} mono />
              <DetailField label={t(locale, "catalog.gtin")} value={variant.gtin} mono />
              <DetailField
                label={t(locale, "catalog.volume")}
                value={variant.volume != null ? String(variant.volume) : undefined}
              />
              <DetailField
                label={t(locale, "catalog.primaryUnit")}
                value={variant.unitId}
                mono
              />
              <DetailField
                label={t(locale, "common.product")}
                value={
                  <Link href={`/catalog/${productId}`} className="ui-link">
                    <BilingualName
                      en={product.nameEn}
                      am={product.nameAm}
                      locale={locale}
                    />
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
