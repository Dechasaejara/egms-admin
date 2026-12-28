import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser, UidComponent, UidPolicy } from "@/lib/api/types";
import { canReadUid } from "@/lib/auth/permissions";
import { getUidPolicyForFeature } from "@/features/uid-policies/api";
import { UID_COMPONENT_TYPES } from "@/features/uid-policies/schemas";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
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
  const currentLabel = `${typeLabel} #${component.position}`;
  const policyTitle = localizedLabel(
    locale,
    policy.nameEn,
    policy.nameAm,
    policy.code,
  );

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/uid-policies/${policyId}`}
        parentLabel={policyTitle}
        currentLabel={currentLabel}
        entityCode={policy.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="uid"
        ariaLabel={t(locale, "common.entitySummary")}
        title={currentLabel}
        subtitle={
          <Link href={`/uid-policies/${policyId}`} className="ui-link">
            <BilingualName en={policy.nameEn} am={policy.nameAm} locale={locale} />
          </Link>
        }
        meta={[
          {
            id: "policy",
            label: t(locale, "common.policy"),
            value: policy.code,
            icon: "shield",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "common.type"),
            value: typeLabel,
            icon: "record",
          },
          {
            id: "position",
            label: t(locale, "uid.position"),
            value: String(component.position),
            icon: "audit",
          },
          {
            id: "width",
            label: t(locale, "uid.width"),
            value: component.width != null ? String(component.width) : undefined,
            icon: "uid",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="uid-policy-component-overview"
            title={t(locale, "uid.components")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewCard
              title={t(locale, "uid.components")}
              description={t(locale, "uid.componentsHint")}
              icon="shield"
            >
              <DetailFieldGrid>
                <DetailField
                  icon="audit"
                  label={t(locale, "common.number")}
                  value={String(component.position)}
                />
                <DetailField icon="record" label={t(locale, "common.type")} value={typeLabel} />
                <DetailField
                  icon="uid"
                  label={t(locale, "uid.typeFixed")}
                  value={component.literalValue}
                  mono
                />
                <DetailField
                  icon="refresh"
                  label={t(locale, "uid.typeSequence")}
                  value={component.sequenceKey}
                  mono
                />
                <DetailField
                  icon="calendar"
                  label={t(locale, "uid.typeDate")}
                  value={component.dateFormat}
                  mono
                />
                <DetailField
                  icon="check"
                  label={t(locale, "uid.typeCheck")}
                  value={component.checksumAlgorithm}
                  mono
                />
                <DetailField
                  icon="record"
                  label={t(locale, "uid.width")}
                  value={component.width != null ? String(component.width) : undefined}
                />
                <DetailField
                  icon="shield"
                  label={t(locale, "common.policy")}
                  value={
                    <Link href={`/uid-policies/${policyId}`} className="ui-link">
                      {policy.code}
                    </Link>
                  }
                />
              </DetailFieldGrid>
            </DetailOverviewCard>
          </DetailPanel>
        }
      />
    </>
  );
}