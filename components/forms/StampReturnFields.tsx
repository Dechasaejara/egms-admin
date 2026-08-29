import { Field, geoLabel } from "@/components/ui/Bilingual";
import { STAMP_RETURN_REASON_CODES, type Facility } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function StampReturnFields({
  locale,
  stampId,
  organizationId,
  facilities,
}: {
  locale: Locale;
  stampId?: string;
  organizationId?: string;
  facilities: Facility[];
}) {
  return (
    <>
      {stampId ? <input type="hidden" name="stampId" value={stampId} /> : null}
      {organizationId ? (
        <input type="hidden" name="organizationId" value={organizationId} />
      ) : null}
      <Field label={t(locale, "common.facilityOptional")}>
        <select className="field" name="facilityId" defaultValue="">
          <option value=""></option>
          {facilities.map((facility) => (
            <option key={facility.id} value={facility.id}>
              {geoLabel(facility, locale)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "common.reasonCode")}>
        <select className="field" name="reasonCode" required defaultValue="">
          <option value="">{t(locale, "common.select")}</option>
          {STAMP_RETURN_REASON_CODES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "common.reason")}>
        <input className="field" name="reason" required />
      </Field>
    </>
  );
}
