import { DetailField } from "@/components/ui/DetailLayout";
import type { GeoNode } from "@/lib/api/types";
import { localizedLabel } from "@/lib/format";
import { resolveGeography, type GeoIds } from "@/lib/geography";
import { t, type Locale } from "@/lib/i18n";

function geoValue(node: GeoNode | undefined, locale: Locale) {
  if (!node) return undefined;
  const label = localizedLabel(locale, node.nameEn, node.nameAm);
  return label === "—" ? undefined : label;
}

export async function GeographyFields({
  locale,
  regionId,
  zoneId,
  woredaId,
  kebeleId,
}: GeoIds & { locale: Locale }) {
  const geo = await resolveGeography({ regionId, zoneId, woredaId, kebeleId });
  return (
    <>
      <DetailField icon="pin" label={t(locale, "common.region")} value={geoValue(geo.region, locale)} />
      <DetailField icon="pin" label={t(locale, "common.zone")} value={geoValue(geo.zone, locale)} />
      <DetailField icon="pin" label={t(locale, "common.woreda")} value={geoValue(geo.woreda, locale)} />
      <DetailField icon="pin" label={t(locale, "common.kebele")} value={geoValue(geo.kebele, locale)} />
    </>
  );
}
