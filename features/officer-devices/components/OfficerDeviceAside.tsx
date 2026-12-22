import { reassignOfficerDeviceAction } from "@/features/officer-devices/actions";
import { DropdownField } from "@/components/ui/Dropdown";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { displayName } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import type { AuthUser } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";

export function OfficerEnrollmentCallout({
  locale,
  trust,
  hasEnrollmentIds,
}: {
  locale: Locale;
  trust: string;
  hasEnrollmentIds: boolean;
}) {
  const messages: string[] = [];
  if (trust === "TRUSTED") messages.push(t(locale, "officerDevices.enrollmentAlreadyTrusted"));
  if (trust === "REVOKED") messages.push(t(locale, "officerDevices.enrollmentRevoked"));
  if (!hasEnrollmentIds) messages.push(t(locale, "officerDevices.enrollmentMissingIds"));

  if (!messages.length) return null;

  return (
    <div className="officer-enrollment-callout" role="status">
      {messages.map((message) => (
        <p key={message} className="officer-enrollment-callout__text">
          {message}
        </p>
      ))}
    </div>
  );
}

const STEPS = ["UNKNOWN", "TRUSTED"] as const;

export function OfficerDeviceTrustRail({
  locale,
  trustStatus,
}: {
  locale: Locale;
  trustStatus: string;
}) {
  const trust = trustStatus.toUpperCase();
  const revoked = trust === "REVOKED";

  return (
    <div className="officer-trust-rail" role="list" aria-label={t(locale, "officerDevices.trustRailLabel")}>
      {revoked ? (
        <div className="officer-trust-rail__banner" role="status">
          <StatusBadge status="REVOKED" locale={locale} />
          <p className="officer-trust-rail__banner-text">{t(locale, "officerDevices.enrollmentRevoked")}</p>
        </div>
      ) : (
        STEPS.map((step, index) => {
          const current =
            (step === "UNKNOWN" && trust === "UNKNOWN") ||
            (step === "TRUSTED" && trust === "TRUSTED");
          const complete = step === "UNKNOWN" && trust === "TRUSTED";
          const state = complete ? "complete" : current ? "current" : "upcoming";
          const titleKey =
            step === "UNKNOWN"
              ? "officerDevices.trustStepRegister"
              : "officerDevices.trustStepEnroll";
          const bodyKey =
            step === "UNKNOWN"
              ? "officerDevices.trustStepRegisterBody"
              : "officerDevices.trustStepEnrollBody";

          return (
            <div
              key={step}
              className={`officer-trust-rail__step officer-trust-rail__step--${state}`}
              role="listitem"
            >
              <span className="officer-trust-rail__index" aria-hidden>
                {complete ? "✓" : index + 1}
              </span>
              <div className="min-w-0">
                <p className="officer-trust-rail__title">{t(locale, titleKey)}</p>
                <p className="officer-trust-rail__body">{t(locale, bodyKey)}</p>
              </div>
              {current || complete ? (
                <StatusBadge status={step} locale={locale} />
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}

export function OfficerDeviceReassignAside({
  locale,
  deviceId,
  officers,
  officerId,
  trustStatus,
}: {
  locale: Locale;
  deviceId: string;
  officers: QueryResult<AuthUser[]>;
  officerId?: string;
  trustStatus?: string;
}) {
  const revoked = (trustStatus ?? "").toUpperCase() === "REVOKED";
  const options =
    officers.ok ? officers.data.filter((officer) => officer.id !== officerId) : [];

  return (
    <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4">
      <div className="min-w-0">
        <h3 className="ds-detail-lifecycle-step-title">{t(locale, "officerDevices.reassign")}</h3>
        <p className="ds-detail-lifecycle-desc">
          {t(
            locale,
            revoked ? "officerDevices.reassignBodyRevoked" : "officerDevices.reassignBody",
          )}
        </p>
      </div>
      {!officers.ok ? <SectionFailure locale={locale} error={officers.error} /> : null}
      <LifecycleNextStep>
        <ConfirmForm
          locale={locale}
          action={reassignOfficerDeviceAction.bind(null, deviceId)}
          className="lifecycle-form stack-rows space-y-3"
          confirmLabel={t(locale, "officerDevices.reassignConfirm")}
        >
          <DropdownField
            locale={locale}
            label={t(locale, "officerDevices.fieldOfficer")}
            name="officerId"
            required
            options={options.map((officer) => ({
              value: officer.id,
              label: displayName(officer),
              searchText: [officer.username, officer.email, displayName(officer)].join(" "),
            }))}
          />
          <SubmitButton locale={locale} layout="full">
            {t(locale, "officerDevices.reassign")}
          </SubmitButton>
        </ConfirmForm>
      </LifecycleNextStep>
    </div>
  );
}
