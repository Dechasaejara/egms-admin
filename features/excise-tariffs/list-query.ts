import { statusLabel, type Locale } from "@/lib/i18n";

export const EXCISE_TARIFF_ACTIVE_ONLY_VALUE = "false";

export type ExciseTariffsListUrlQuery = {
  includeInactive: boolean;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseExciseTariffsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ExciseTariffsListUrlQuery {
  const raw = one(searchParams.includeInactive)?.trim().toLowerCase();
  return { includeInactive: raw !== EXCISE_TARIFF_ACTIVE_ONLY_VALUE };
}

export function exciseTariffActiveFacetOptions(locale: Locale) {
  return [
    {
      value: EXCISE_TARIFF_ACTIVE_ONLY_VALUE,
      label: statusLabel(locale, "ACTIVE"),
    },
  ];
}
