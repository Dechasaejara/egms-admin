import { reassignOfficerDeviceAction } from "@/features/officer-devices/actions";
import { DropdownField } from "@/components/ui/Dropdown";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { displayName } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import type { AuthUser } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";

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