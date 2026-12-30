import type { ReactNode } from "react";
import { FieldGroup, FormGrid, FormGridItem } from "@/components/ui/FormGrid";
import { TextField } from "@/components/ui/TextField";
import { localizedLabel } from "@/lib/format";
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
  return <span>{localizedLabel(locale ?? "en", en, am)}</span>;
}

export function geoLabel(node: { nameEn?: string | null; nameAm?: string | null }, locale: Locale) {
  return localizedLabel(locale, node.nameEn, node.nameAm);
}

export function Field({
  label,
  children,
  htmlFor,
  hint,
  error,
  required,
  optional,
}: {
  label: string;
  children: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <FieldGroup
      label={label}
      htmlFor={htmlFor}
      hint={hint}
      error={error}
      required={required}
      optional={optional ?? !required}
    >
      {children}
    </FieldGroup>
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
    <FormGrid>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, enKey)}
          name={enName}
          defaultValue={enDefault}
          required={required}
          dir="ltr"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, amKey)}
          name={amName}
          defaultValue={amDefault}
          required={required}
          lang="am"
        />
      </FormGridItem>
    </FormGrid>
  );
}
