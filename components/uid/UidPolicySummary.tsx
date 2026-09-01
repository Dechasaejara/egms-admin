import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { UidPolicy } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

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

function componentDetail(component: NonNullable<UidPolicy["components"]>[number]) {
  return (
    component.literalValue ??
    component.sequenceKey ??
    component.dateFormat ??
    component.checksumAlgorithm ??
    ""
  );
}

function componentLabel(locale: Locale, component: NonNullable<UidPolicy["components"]>[number]) {
  const typeLabel = t(locale, (TYPE_KEYS[component.type] ?? "common.type") as "uid.typeFixed");
  const detail = componentDetail(component);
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

      {components.length ? (
        <div>
          <p className="label">{t(locale, "uid.components")}</p>
          <ol className="uid-component-list">
            {components.map((component, index) => (
              <li key={`${component.position}-${component.type}`} className="uid-component-item">
                <span className="uid-component-index">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">
                    {t(locale, (TYPE_KEYS[component.type] ?? "common.type") as "uid.typeFixed")}
                  </p>
                  <p className="font-mono text-xs text-ink-soft">
                    {componentDetail(component) || "—"}
                    {component.type === "SEQUENCE" && component.width
                      ? ` · ${t(locale, "uid.width")} ${component.width}`
                      : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
