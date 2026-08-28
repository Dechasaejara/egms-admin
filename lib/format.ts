import type { Locale } from "@/lib/i18n/config";

export function formatQty(value: number | undefined | null, locale: Locale = "en") {
  if (value === undefined || value === null) return "—";
  return value.toLocaleString(locale === "am" ? "am-ET" : "en-US");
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

export function shortId(value?: string | null) {
  if (!value) return "—";
  return value.length > 12 ? `${value.slice(0, 8)}…` : value;
}
