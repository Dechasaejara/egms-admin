"use client";

import { useMemo, useState } from "react";
import { UidComponentsEditor } from "@/features/uid-policies/forms/UidComponentsEditor";
import { Field } from "@/components/ui/Bilingual";
import type { UidComponent } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { buildUidTemplateFromComponents } from "@/lib/validation/uid-policy";
import {
  sanitizeUidComponentsForCreate,
  uidComponentDefaults,
} from "@/lib/validation/uid-components";

function initialComponents(source?: UidComponent[]) {
  if (source?.length) {
    return sanitizeUidComponentsForCreate(source);
  }
  return [
    uidComponentDefaults("ORGANIZATION_CODE", 0),
    uidComponentDefaults("PRODUCT_CODE", 1),
    uidComponentDefaults("SEQUENCE", 2),
  ];
}

export function UidPolicyFormatSection({
  locale,
  validationRegex = "",
  minLength,
  maxLength,
  components: sourceComponents,
  modal = false,
}: {
  locale: Locale;
  validationRegex?: string;
  minLength?: number;
  maxLength?: number;
  components?: UidComponent[];
  modal?: boolean;
}) {
  const [components, setComponents] = useState<UidComponent[]>(() =>
    initialComponents(sourceComponents),
  );
  const template = useMemo(
    () => buildUidTemplateFromComponents(components),
    [components],
  );
  const spanClass = modal ? "col-span-full" : "page-form-grid-span-2";

  return (
    <>
      <p className={`page-form-group-label ${modal ? "" : spanClass}`}>
        {t(locale, "uid.formFormat")}
      </p>
      <div className={spanClass}>
        <Field label={t(locale, "common.template")} required>
          <input
            className="field font-mono"
            name="template"
            required
            readOnly
            value={template}
            aria-describedby="uid-template-hint"
          />
          <p id="uid-template-hint" className="mt-1 text-sm text-ink-soft">
            {t(locale, "uid.templateFromSegments")}
          </p>
        </Field>
      </div>
      <Field label={t(locale, "common.validationRegex")} optional>
        <input
          className="field font-mono"
          name="validationRegex"
          defaultValue={validationRegex}
        />
      </Field>
      <Field label={t(locale, "common.minLength")} optional>
        <input
          className="field"
          name="minLength"
          type="number"
          min={1}
          defaultValue={minLength ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.maxLength")} optional>
        <input
          className="field"
          name="maxLength"
          type="number"
          min={1}
          defaultValue={maxLength ?? ""}
        />
      </Field>

      <p className={`page-form-group-label ${modal ? "" : spanClass}`}>
        {t(locale, "uid.formComponents")}
      </p>
      <div className={spanClass}>
        <UidComponentsEditor
          locale={locale}
          components={components}
          onComponentsChange={setComponents}
        />
      </div>
    </>
  );
}
