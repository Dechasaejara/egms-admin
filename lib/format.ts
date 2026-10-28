import type { LicenseType } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";

export function coerceQty(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "bigint") {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function formatQty(value: number | string | undefined | null, locale: Locale = "en") {
  const qty = coerceQty(value);
  if (qty === undefined) return "—";
  return qty.toLocaleString(locale === "am" ? "am-ET" : "en-US");
}

export function formatEtb(value: number | undefined | null, locale: Locale = "en") {
  if (value === undefined || value === null) return "—";
  const amount = value.toLocaleString(locale === "am" ? "am-ET" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `ETB ${amount}`;
}

export function formatDate(iso?: string | null, _locale: Locale = "en") {
  if (!iso) return "—";
  const [datePart] = iso.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  return `${dd}/${mm}/${year}`;
}

export function formatDateTime(iso?: string | null, locale: Locale = "en") {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const tag = locale === "am" ? "am-ET" : "en-US";
  const day = new Intl.DateTimeFormat(tag, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat(tag, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day} · ${time}`;
}

export function localizedLabel(
  locale: Locale,
  en?: string | null,
  am?: string | null,
  fallback?: string,
) {
  const primary = locale === "am" ? am || en : en || am;
  return primary || fallback || "—";
}

export function titleCase(value?: string | null) {
  if (!value) return "—";
  return value
    .toLowerCase()
    .split(/[\s_]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function statusKey(status?: string | null) {
  return (status ?? "").toUpperCase().replace(/\s+/g, "_");
}

export function licenseTypeValue(type: LicenseType | string) {
  if (typeof type === "string") return type.trim();
  return (type.code ?? type.id ?? type.name ?? "").trim();
}

export function licenseTypeLabel(type: LicenseType | string, locale: Locale) {
  const code = licenseTypeValue(type);
  const nameEn =
    typeof type === "string" ? "" : type.nameEn ?? type.labelEn ?? type.name ?? "";
  const nameAm = typeof type === "string" ? "" : type.nameAm ?? type.labelAm;
  const primary = locale === "am" ? nameAm || nameEn : nameEn || nameAm;
  const display = primary || titleCase(code);
  if (code && display.toUpperCase() !== code.toUpperCase()) {
    return `${display} (${code})`;
  }
  return display || "—";
}

export function shortId(value?: string | null) {
  if (!value) return "—";
  return value.length > 12 ? `${value.slice(0, 8)}…` : value;
}
