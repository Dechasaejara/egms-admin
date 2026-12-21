import { SCHEDULE_LIST_STATUSES } from "@/features/schedules/schemas";
import { statusLabel, type Locale } from "@/lib/i18n";

export function scheduleStatusFacetOptions(locale: Locale) {
  return SCHEDULE_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}
