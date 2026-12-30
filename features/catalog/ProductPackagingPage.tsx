import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProductPackagingModel } from "@/features/catalog/api";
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
import { packLevelLabel } from "@/lib/product-packaging";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const productTitle = localizedLabel(
    locale,
    product.nameEn,
    product.nameAm,
    productId.slice(0, 8),
  );
  const packagingTitle = `${packLevelLabel(locale, packaging.level)} · ${packaging.code}`;
  const active = normalizeStatus(packaging.status) === "ACTIVE";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/catalog/${productId}`}
        parentLabel={productTitle}
        currentLabel={packagingTitle}
        entityCode={packaging.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="inventory"
        ariaLabel={t(locale, "common.entitySummary")}
        title={packagingTitle}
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
        status={packaging.status}
        meta={[
          {
            id: "level",
            label: t(locale, "catalog.packagingLevel"),
            value: packLevelLabel(locale, packaging.level),
            icon: "inventory",
          },
          {
            id: "code",
            label: t(locale, "common.code"),
            value: packaging.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "units",
            label: t(locale, "catalog.unitsPerParent"),
            value:
              packaging.unitsPerParent != null
                ? String(packaging.unitsPerParent)
                : undefined,
            icon: "record",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="packaging-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.profile")}
                  description={t(locale, "catalog.overviewHint")}
                  icon="inventory"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="inventory"
                      label={t(locale, "catalog.packagingLevel")}
                      value={packLevelLabel(locale, packaging.level)}
                    />
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={packaging.code}
                      mono
                    />
                    <DetailField
                      label={t(locale, "catalog.unitsPerParent")}
                      value={
                        packaging.unitsPerParent != null
                          ? String(packaging.unitsPerParent)
                          : undefined
                      }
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
                      value={
                        <StatusBadge status={packaging.status} locale={locale} />
                      }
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