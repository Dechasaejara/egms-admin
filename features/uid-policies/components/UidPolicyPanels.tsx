import {
  activateUidAction,
  approveUidAction,
  retireUidAction,
  submitUidAction,
  validateUidAction,
} from "@/lib/actions/uid";
import { UidPreviewForm } from "@/features/uid-policies/forms/UidPreviewForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import type { UidPolicy } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { normalizeStatus, uidPolicyActions } from "@/features/workflows/workflow";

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

export function UidPolicySummary({
  locale,
  policy,
}: {
  locale: Locale;
  policy: UidPolicy;
}) {
  const components = [...(policy.components ?? [])].sort(
    (left, right) => left.position - right.position,
  );

  return (
    <div className="uid-policy-summary space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">
            <BilingualName en={policy.nameEn} am={policy.nameAm} locale={locale} />
          </h3>
          <p className="mt-1 font-mono text-sm text-ink-soft">{policy.code}</p>
        </div>
        <StatusBadge status={policy.status} locale={locale} />
      </div>

      {policy.template ? (
        <div>
          <p className="label">{t(locale, "uid.templatePreview")}</p>
          <p className="mt-1 font-mono text-sm text-ink">{policy.template}</p>
          {components.length ? (
            <div className="uid-template-chain" aria-hidden>
              {components.map((component) => (
                <span key={`${component.position}-${component.type}`} className="uid-template-segment">
                  {componentLabel(locale, component)}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <dl className="uid-policy-meta">
        <div>
          <dt className="label">{t(locale, "common.priority")}</dt>
          <dd className="text-sm text-ink">{policy.priority ?? "—"}</dd>
        </div>
        <div>
          <dt className="label">{t(locale, "common.organization")}</dt>
          <dd className="text-sm text-ink">{policy.organizationId ?? t(locale, "common.all")}</dd>
        </div>
        <div>
          <dt className="label">{t(locale, "common.product")}</dt>
          <dd className="text-sm text-ink">{policy.productId ?? t(locale, "common.all")}</dd>
        </div>
        <div>
          <dt className="label">{t(locale, "common.markingType")}</dt>
          <dd className="text-sm text-ink">{policy.markingTypeId ?? t(locale, "common.all")}</dd>
        </div>
        {policy.approvedAt ? (
          <div>
            <dt className="label">{t(locale, "uid.approvedAt")}</dt>
            <dd className="text-sm text-ink">{formatDate(policy.approvedAt, locale)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="label">{t(locale, "common.validationRegex")}</dt>
          <dd className="font-mono text-sm text-ink">{policy.validationRegex || "—"}</dd>
        </div>
        <div>
          <dt className="label">{t(locale, "common.minLength")}</dt>
          <dd className="text-sm text-ink">{policy.minLength ?? "—"}</dd>
        </div>
        <div>
          <dt className="label">{t(locale, "common.maxLength")}</dt>
          <dd className="text-sm text-ink">{policy.maxLength ?? "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

export function UidPolicyActions({
  locale,
  policyId,
  status,
  approvedAt,
  canCreate,
  canApprove,
}: {
  locale: Locale;
  policyId: string;
  status?: string;
  approvedAt?: string;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const actions = uidPolicyActions(status, approvedAt);

  return (
    <>
      {canCreate && actions.validate ? (
        <WorkflowForm
          locale={locale}
          action={validateUidAction.bind(null, policyId)}
          label={t(locale, "actions.validate")}
          variant="primary"
          pendingMessage={t(locale, "uid.validating")}
          successMessage={t(locale, "uid.validationPassed")}
        />
      ) : null}
      {canCreate && actions.submit ? (
        <WorkflowForm
          locale={locale}
          action={submitUidAction.bind(null, policyId)}
          label={t(locale, "actions.submit")}
          variant={actions.validate ? "ghost" : "primary"}
        />
      ) : null}
      {canApprove && actions.approve ? (
        <WorkflowForm
          locale={locale}
          action={approveUidAction.bind(null, policyId)}
          label={t(locale, "actions.approve")}
          variant="primary"
        />
      ) : null}
      {canApprove && actions.activate ? (
        <div className={lifecycleFormClass}>
          <p className="text-sm text-ink-soft">{t(locale, "uid.activateNote")}</p>
          <WorkflowForm
            locale={locale}
            action={activateUidAction.bind(null, policyId)}
            label={t(locale, "actions.activate")}
            variant="primary"
          />
        </div>
      ) : null}
      {canApprove && actions.retire ? (
        <WorkflowForm
          locale={locale}
          action={retireUidAction.bind(null, policyId)}
          label={t(locale, "actions.retire")}
          variant="danger"
        />
      ) : null}
    </>
  );
}

export function EditUidPolicyPanel({
  locale,
  policy,
  canCreate,
  canApprove,
}: {
  locale: Locale;
  policy: UidPolicy;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const status = normalizeStatus(policy.status);
  const actions = uidPolicyActions(policy.status, policy.approvedAt);
  const showPreview = actions.preview;
  const showActions = status !== "RETIRED";

  return (
    <div className="grid gap-5">
      <UidPolicySummary locale={locale} policy={policy} />
      {showActions ? (
        <LifecycleAside
          locale={locale}
          title={t(locale, "uid.workflowTitle")}
          description={t(locale, "common.lifecycleHint")}
        >
          <UidPolicyActions
            locale={locale}
            policyId={policy.id}
            status={policy.status}
            approvedAt={policy.approvedAt}
            canCreate={canCreate}
            canApprove={canApprove}
          />
        </LifecycleAside>
      ) : (
        <LifecycleAside
          locale={locale}
          title={t(locale, "uid.workflowTitle")}
          description={t(locale, "common.lifecycleHint")}
        />
      )}
      {showPreview ? (
        <div className="space-y-3">
          <div>
            <p className="label">{t(locale, "uid.preview")}</p>
            <p className="text-sm text-ink-soft">{t(locale, "uid.previewOptional")}</p>
          </div>
          <UidPreviewForm policyId={policy.id} locale={locale} />
        </div>
      ) : null}
    </div>
  );
}
