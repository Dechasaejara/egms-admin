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
import { packLevelLabel } from "@/lib/product-packaging";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductPackagingPage({
  params,
}: {
  params: Promise<{ id: string; packagingId: string }>;
}) {
  const [{ id, packagingId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const product = await queryRecord((token) => getProduct(token, id));
  if (!product.ok) {
    return <PageFailure locale={locale} error={product.error} />;
  }

  const packaging = (product.data.packaging ?? []).find((item) => item.id === packagingId);
  if (!packaging) {
    notFound();
  }

  const item = product.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={`${packLevelLabel(locale, packaging.level)} · ${packaging.code}`}
        status={packaging.status}
        breadcrumbLabels={{
          [id]: localizedLabel(locale, item.nameEn, item.nameAm, id.slice(0, 8)),
        }}
        meta={
          <Link href={`/catalog/${id}`} className="ui-link">
            <BilingualName en={item.nameEn} am={item.nameAm} locale={locale} />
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
                  <Link href={`/catalog/${id}`} className="ui-link">
                    <BilingualName en={item.nameEn} am={item.nameAm} locale={locale} />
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
