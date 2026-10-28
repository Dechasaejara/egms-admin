"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Field } from "@/components/ui/Bilingual";
import { t, type Locale } from "@/lib/i18n";
import type { Facility, ProductionLine } from "@/lib/api/types";

export function ScheduleScope({
  locale,
  facilities,
  lines,
  facilityId,
  productionLineId,
}: {
  locale: Locale;
  facilities: Facility[];
  lines: ProductionLine[];
  facilityId?: string;
  productionLineId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string, clear: string[] = []) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    for (const item of clear) params.delete(item);
    const query = params.toString();
    router.push(query ? `/schedules?${query}` : "/schedules");
  }

  return (
    <>
      <Field label={t(locale, "common.facility")}>
        <select
          className="field"
          name="facilityId"
          value={facilityId ?? ""}
          onChange={(event) => setParam("facilityId", event.target.value, ["productionLineId"])}
        >
          <option value="">{t(locale, "platform.wholeOrganization")}</option>
          {facilities.map((facility) => (
            <option key={facility.id} value={facility.id}>
              {facility.nameEn}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "platform.productionLine")}>
        <select
          className="field"
          name="productionLineId"
          value={productionLineId ?? ""}
          onChange={(event) => setParam("productionLineId", event.target.value)}
          disabled={!facilityId}
        >
          <option value="">{t(locale, "platform.anyLine")}</option>
          {lines.map((line) => (
            <option key={line.id} value={line.id}>
              {line.name || line.lineCode}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
