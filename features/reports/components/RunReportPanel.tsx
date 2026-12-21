"use client";

import { useMemo, useState } from "react";
import { RunReportForm } from "@/features/reports/components/RunReportForm";
import { DropdownField } from "@/components/ui/Dropdown";
import type { ReportDefinition } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function RunReportPanel({
  locale,
  definitions,
  initialCode,
}: {
  locale: Locale;
  definitions: ReportDefinition[];
  initialCode?: string;
}) {
  const defaultCode = useMemo(() => {
    if (initialCode && definitions.some((item) => item.code === initialCode)) {
      return initialCode;
    }
    return definitions[0]?.code ?? "";
  }, [definitions, initialCode]);

  const [code, setCode] = useState(defaultCode);
  const definition = definitions.find((item) => item.code === code) ?? definitions[0];

  if (!definition) return null;

  return (
    <div className="space-y-4">
      {definitions.length > 1 ? (
        <DropdownField
          label={t(locale, "reports.selectDefinition")}
          locale={locale}
          value={code}
          clearable={false}
          required
          onValueChange={setCode}
          options={definitions.map((item) => ({
            value: item.code,
            label: item.code,
          }))}
        />
      ) : null}
      <RunReportForm key={definition.code} locale={locale} definition={definition} />
    </div>
  );
}
