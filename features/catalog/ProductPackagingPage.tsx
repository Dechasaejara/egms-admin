import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProductPackagingModel } from "@/features/catalog/load-product-child";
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
import { packLevelLabel } from "@/lib/product-packaging";

export async function ProductPackagingPage({
  locale,
  actor,
  productId,
  packagingId,
}: {
  locale: Locale;
  actor: AuthUser;
  productId: string;
  packagingId: string;
}) {
  const model = await loadProductPackagingModel(productId, packagingId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  if (!model.data) notFound();

  const { product, packaging } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={`${packLevelLabel(locale, packaging.level)} · ${packaging.code}`}
        status={packaging.status}
        breadcrumbLabels={{
          [productId]: localizedLabel(
            locale,
            product.nameEn,
            product.nameAm,
            productId.slice(0, 8),
          ),
        }}
        meta={
          <Link href={`/catalog/${productId}`} className="ui-link">
            <BilingualName
              en={product.nameEn}
              am={product.nameAm}
              locale={locale}
            />
          </Link>
        }
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "catalog.packagingLevel")}
                value={packLevelLabel(locale, packaging.level)}
              />
              <DetailField label={t(locale, "common.code")} value={packaging.code} mono />
              <DetailField
                label={t(locale, "catalog.unitsPerParent")}
                value={
                  packaging.unitsPerParent != null
                    ? String(packaging.unitsPerParent)
                    : undefined
                }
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
                value={<StatusBadge status={packaging.status} locale={locale} />}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
