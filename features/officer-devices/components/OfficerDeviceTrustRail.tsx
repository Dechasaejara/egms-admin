import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";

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
