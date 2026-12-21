import Link from "next/link";
import { notFound } from "next/navigation";
import { getUidPolicy } from "@/lib/api/uid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadUid } from "@/lib/auth/permissions";
import { localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const TYPE_KEYS: Record<string, string> = {
  FIXED_TEXT: "uid.typeFixed",
  ORGANIZATION_CODE: "uid.typeOrg",
  PRODUCT_CODE: "uid.typeProduct",
  MARKING_TYPE_CODE: "uid.typeMarking",
  FACILITY_CODE: "uid.typeFacility",
  DATE: "uid.typeDate",
  SEQUENCE: "uid.typeSequence",
  CHECK_DIGIT: "uid.typeCheck",
};

export default async function UidPolicyComponentPage({
  params,
}: {
  params: Promise<{ id: string; position: string }>;
}) {
  const [{ id, position: rawPosition }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

    const position = Number(rawPosition);
  if (!Number.isFinite(position)) notFound();

  const policy = await queryRecord((token) => getUidPolicy(token, id));
  if (!policy.ok) {
    return <PageFailure locale={locale} error={policy.error} />;
  }

  const component = (policy.data.components ?? []).find((item) => item.position === position);
  if (!component) notFound();

  const site = policy.data;
  const typeLabel = t(locale, (TYPE_KEYS[component.type] ?? "common.type") as "uid.typeFixed");

  return (
    <>
      <PageHeader
        locale={locale}
        title={`${typeLabel} #${component.position}`}
        description={site.code}
        breadcrumbLabels={{
          [id]: localizedLabel(locale, site.nameEn, site.nameAm, site.code),
        }}
        meta={<span className="font-mono">{site.template ?? site.code}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.number")} value={String(component.position)} />
              <DetailField label={t(locale, "common.type")} value={typeLabel} />
              <DetailField label={t(locale, "uid.typeFixed")} value={component.literalValue} mono />
              <DetailField label={t(locale, "uid.typeSequence")} value={component.sequenceKey} mono />
              <DetailField label={t(locale, "uid.typeDate")} value={component.dateFormat} mono />
              <DetailField label={t(locale, "uid.typeCheck")} value={component.checksumAlgorithm} mono />
              <DetailField
                label={t(locale, "uid.width")}
                value={component.width != null ? String(component.width) : undefined}
              />
              <DetailField
                label={t(locale, "common.policy")}
                value={
                  <Link href={`/uid-policies/${id}`} className="ui-link">
                    {site.code}
                  </Link>
                }
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
