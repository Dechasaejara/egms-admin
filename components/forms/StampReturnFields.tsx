import { Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { STAMP_RETURN_REASON_CODES, type Facility } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function StampReturnFields({
  locale,
  stampId,
  stampIds,
  organizationId,
  facilities,
}: {
  locale: Locale;
  stampId?: string;
  stampIds?: string[];
  organizationId?: string;
  facilities: Facility[];
}) {
  const ids = stampIds?.length ? stampIds : stampId ? [stampId] : [];

  return (
    <>
      {ids.map((id) => (
        <input key={id} type="hidden" name="stampId" value={id} />
      ))}
      {organizationId ? (
        <input type="hidden" name="organizationId" value={organizationId} />
      ) : null}
      <DropdownField
        label={t(locale, "common.facilityOptional")}
        locale={locale}
        name="facilityId"
        placeholder={t(locale, "common.optional")}
        options={facilities.map((facility) => ({
          value: facility.id,
          label: geoLabel(facility, locale),
        }))}
      />
      <DropdownField
        label={t(locale, "common.reasonCode")}
        locale={locale}
        name="reasonCode"
        required
        placeholder={t(locale, "common.select")}
        options={STAMP_RETURN_REASON_CODES.map((code) => ({
          value: code,
          label: code,
        }))}
      />
      <Field label={t(locale, "common.reason")}>
        <input className="field" name="reason" required />
      </Field>
    </>
  );
}
