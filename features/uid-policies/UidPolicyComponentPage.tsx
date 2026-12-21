import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser, UidComponent, UidPolicy } from "@/lib/api/types";
import { canReadUid } from "@/lib/auth/permissions";
import { getUidPolicyForFeature } from "@/features/uid-policies/api";
import { UID_COMPONENT_TYPES } from "@/features/uid-policies/schemas";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";

const TYPE_KEYS: Record<(typeof UID_COMPONENT_TYPES)[number], string> = {
  FIXED_TEXT: "uid.typeFixed",
  ORGANIZATION_CODE: "uid.typeOrg",
  PRODUCT_CODE: "uid.typeProduct",
  MARKING_TYPE_CODE: "uid.typeMarking",
  FACILITY_CODE: "uid.typeFacility",
  DATE: "uid.typeDate",
  SEQUENCE: "uid.typeSequence",
  CHECK_DIGIT: "uid.typeCheck",
};

type UidPolicyComponentModel = {
  policy: UidPolicy;
  component: UidComponent;
};

async function loadUidPolicyComponentModel(
  actor: AuthUser,
  id: string,
  rawPosition: string,
): Promise<FeatureResult<UidPolicyComponentModel | null>> {
  if (!canReadUid(actor)) return { kind: "forbidden" };

  const position = Number(rawPosition);
  if (!Number.isFinite(position)) return { kind: "ok", data: null };

  const policy = await queryRecord((token) => getUidPolicyForFeature(token, id));
  if (!policy.ok) return { kind: "error", error: policy.error };

  const component = (policy.data.components ?? []).find(
    (item) => item.position === position,
  );
  if (!component) return { kind: "ok", data: null };

  return { kind: "ok", data: { policy: policy.data, component } };
}

export async function UidPolicyComponentPage({
  locale,
  actor,
  policyId,
  position,
}: {
  locale: Locale;
  actor: AuthUser;
  policyId: string;
  position: string;
}) {
  const model = await loadUidPolicyComponentModel(actor, policyId, position);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  if (!model.data) notFound();

  const { policy, component } = model.data;
  const typeKey =
    TYPE_KEYS[component.type as (typeof UID_COMPONENT_TYPES)[number]] ??
    "common.type";
  const typeLabel = t(locale, typeKey as "uid.typeFixed");

  return (
    <>
      <PageHeader
        locale={locale}
        title={`${typeLabel} #${component.position}`}
        description={policy.code}
        breadcrumbLabels={{
          [policyId]: localizedLabel(
            locale,
            policy.nameEn,
            policy.nameAm,
            policy.code,
          ),
        }}
        meta={<span className="font-mono">{policy.template ?? policy.code}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.number")}
                value={String(component.position)}
              />
              <DetailField label={t(locale, "common.type")} value={typeLabel} />
              <DetailField
                label={t(locale, "uid.typeFixed")}
                value={component.literalValue}
                mono
              />
              <DetailField
                label={t(locale, "uid.typeSequence")}
                value={component.sequenceKey}
                mono
              />
              <DetailField
                label={t(locale, "uid.typeDate")}
                value={component.dateFormat}
                mono
              />
              <DetailField
                label={t(locale, "uid.typeCheck")}
                value={component.checksumAlgorithm}
                mono
              />
              <DetailField
                label={t(locale, "uid.width")}
                value={
                  component.width != null ? String(component.width) : undefined
                }
              />
              <DetailField
                label={t(locale, "common.policy")}
                value={
                  <Link href={`/uid-policies/${policyId}`} className="ui-link">
                    {policy.code}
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
