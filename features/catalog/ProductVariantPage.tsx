import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProductVariantModel } from "@/features/catalog/api";
import type { AuthUser } from "@/lib/api/types";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const productTitle = localizedLabel(
    locale,
    product.nameEn,
    product.nameAm,
    productId.slice(0, 8),
  );
  const variantTitle = localizedLabel(
    locale,
    variant.nameEn,
    variant.nameAm,
    variant.code,
  );
  const active = normalizeStatus(variant.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/catalog/${productId}`}
        parentLabel={productTitle}
        currentLabel={variantTitle}
        entityCode={variant.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="product"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName
            en={variant.nameEn}
            am={variant.nameAm}
            locale={locale}
          />
        }
        subtitle={
          <Link href={`/catalog/${productId}`} className="ui-link">
            <BilingualName
              en={product.nameEn}
              am={product.nameAm}
              locale={locale}
            />
          </Link>
        }
        verified={active}
        verifiedLabel={t(locale, "common.verified")}
        status={variant.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: variant.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "sku",
            label: t(locale, "catalog.sku"),
            value: variant.sku,
            icon: "uid",
            mono: true,
          },
          {
            id: "gtin",
            label: t(locale, "catalog.gtin"),
            value: variant.gtin,
            icon: "qr",
            mono: true,
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="variant-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.profile")}
                  description={t(locale, "catalog.overviewHint")}
                  icon="product"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="product"
                      label={t(locale, "common.name")}
                      value={
                        <BilingualName
                          en={variant.nameEn}
                          am={variant.nameAm}
                          locale={locale}
                        />
                      }
                    />
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={variant.code}
                      mono
                    />
                    <DetailField
                      label={t(locale, "catalog.sku")}
                      value={variant.sku}
                      mono
                    />
                    <DetailField
                      icon="qr"
                      label={t(locale, "catalog.gtin")}
                      value={variant.gtin}
                      mono
                    />
                    <DetailField
                      label={t(locale, "catalog.volume")}
                      value={
                        variant.volume != null ? String(variant.volume) : undefined
                      }
                    />
                    <DetailField
                      label={t(locale, "catalog.primaryUnit")}
                      value={variant.unitId}
                      mono
                    />
                    <DetailField
                      icon="product"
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
                </DetailOverviewCard>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}