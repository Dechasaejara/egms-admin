import { UidPreviewForm } from "@/components/forms/UidPreviewForm";
import { UidGeneratePanel } from "@/components/uid/UidGeneratePanel";
import { UidPolicyActions } from "@/components/uid/UidPolicyActions";
import { UidPolicySummary } from "@/components/uid/UidPolicySummary";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailLayout, DetailPanel } from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import type { UidPolicy } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import {
  UID_PHASE_BODY,
  uidCurrentPhase,
} from "@/lib/uid-policy";
import { normalizeStatus, uidPolicyActions } from "@/lib/workflow";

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

function componentLabel(locale: Locale, component: NonNullable<UidPolicy["components"]>[number]) {
  const typeLabel = t(locale, (TYPE_KEYS[component.type] ?? "common.type") as "uid.typeFixed");
  const detail =
    component.literalValue ??
    component.sequenceKey ??
    component.dateFormat ??
    component.checksumAlgorithm ??
    "";
  if (detail) return `${typeLabel} (${detail})`;
  return typeLabel;
}

export function UidPolicyWizard({
  locale,
  policy,
  canCreate,
  canApprove,
  livePolicyId,
}: {
  locale: Locale;
  policy: UidPolicy;
  canCreate: boolean;
  canApprove: boolean;
  livePolicyId?: string;
}) {
  const phase = uidCurrentPhase(policy);
  const status = normalizeStatus(policy.status);
  const isLive = Boolean(livePolicyId && policy.id === livePolicyId);
  const actions = uidPolicyActions(policy.status, policy.approvedAt);
  const showPreview = actions.preview;
  const showActions = status !== "RETIRED";
  const components = [...(policy.components ?? [])].sort(
    (left, right) => left.position - right.position,
  );

  return (
    <>
      {isLive && status === "ACTIVE" ? (
        <p className="uid-status-banner uid-status-banner-live">{t(locale, "uid.activeBanner")}</p>
      ) : null}
      {status === "RETIRED" ? (
        <p className="uid-status-banner">{t(locale, "uid.retiredNote")}</p>
      ) : null}
      {status === "PENDING_APPROVAL" && policy.approvedAt ? (
        <p className="uid-status-banner">{t(locale, "uid.approvedPendingNote")}</p>
      ) : null}

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <UidPolicySummary locale={locale} policy={policy} />
            </DetailPanel>
            {components.length ? (
              <DetailPanel title={t(locale, "uid.components")}>
                <DataGrid
                  locale={locale}
                  features={{ ...NESTED_GRID_FEATURES, edit: canCreate }}
                  initialPageSize={5}
                  exportFilename="egms-uid-policy-components"
                  viewHref={`/uid-policies/${policy.id}/components/{id}`}
                  editHref={canCreate ? `/uid-policies/${policy.id}` : undefined}
                  rowIds={components.map((component) => String(component.position))}
                  columns={[
                    t(locale, "common.number"),
                    t(locale, "common.type"),
                    t(locale, "common.details"),
                  ]}
                  rows={components.map((component) => [
                    component.position,
                    t(locale, (TYPE_KEYS[component.type] ?? "common.type") as "uid.typeFixed"),
                    component.literalValue ??
                      component.sequenceKey ??
                      component.dateFormat ??
                      component.checksumAlgorithm ??
                      "—",
                  ])}
                  searchValues={components.map((component) =>
                    [component.position, component.type, componentLabel(locale, component)]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={components.map((component) => ({
                    number: component.position,
                    type: component.type,
                  }))}
                  empty={t(locale, "uid.components")}
                />
              </DetailPanel>
            ) : null}
            {showPreview ? (
              <DetailPanel
                title={t(locale, "uid.preview")}
                description={t(locale, "uid.previewOptional")}
              >
                <UidPreviewForm policyId={policy.id} locale={locale} />
              </DetailPanel>
            ) : null}
            {status === "ACTIVE" && canCreate ? (
              <DetailPanel title={t(locale, "uid.generateTitle")}>
                <UidGeneratePanel
                  locale={locale}
                  defaultPolicyId={policy.id}
                  embedded
                  canGenerate={canCreate}
                />
              </DetailPanel>
            ) : null}
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "uid.workflowTitle")}
            description={
              showActions ? t(locale, UID_PHASE_BODY[phase]) : t(locale, "common.lifecycleHint")
            }
          >
            {showActions ? (
              <UidPolicyActions
                locale={locale}
                policyId={policy.id}
                status={policy.status}
                approvedAt={policy.approvedAt}
                canCreate={canCreate}
                canApprove={canApprove}
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
