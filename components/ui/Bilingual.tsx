import type { ReactNode } from "react";
import { t, type Locale } from "@/lib/i18n";

export function BilingualName({
  en,
  am,
  locale,
}: {
  en?: string | null;
  am?: string | null;
  locale?: Locale;
}) {
  const primary = locale === "am" ? am || en : en || am;
  const secondary = locale === "am" ? en : am;
  if (!primary) return <span>—</span>;
  return (
    <span>
      {primary}
      {secondary && secondary !== primary ? (
        <span className="mt-0.5 block text-xs font-normal text-muted">
          {secondary}
        </span>
      ) : null}
    </span>
  );
}

export function geoLabel(node: { nameEn: string; nameAm?: string }, locale: Locale) {
  const primary = locale === "am" ? node.nameAm || node.nameEn : node.nameEn;
  const secondary = locale === "am" ? node.nameEn : node.nameAm;
  if (secondary && secondary !== primary) return `${primary} · ${secondary}`;
  return primary;
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function BilingualField({
  locale,
  enName,
  amName,
  enDefault,
  amDefault,
  required,
  kind = "name",
}: {
  locale: Locale;
  enName: string;
  amName: string;
  enDefault?: string;
  amDefault?: string;
  required?: boolean;
  kind?: "name" | "legal" | "brand";
}) {
  const enKey =
    kind === "legal"
      ? "common.legalEn"
      : kind === "brand"
        ? "common.brandEn"
        : "common.nameEn";
  const amKey =
    kind === "legal"
      ? "common.legalAm"
      : kind === "brand"
        ? "common.brandAm"
        : "common.nameAm";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t(locale, enKey)}>
        <input
          className="field"
          name={enName}
          defaultValue={enDefault}
          required={required}
          dir="ltr"
        />
      </Field>
      <Field label={t(locale, amKey)}>
        <input
          className="field"
          name={amName}
          defaultValue={amDefault}
          required={required}
          lang="am"
        />
      </Field>
    </div>
  );
}
