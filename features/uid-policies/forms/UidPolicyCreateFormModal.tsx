"use client";

import { useEffect, useState } from "react";
import { UidPolicyForm } from "@/features/uid-policies/forms/UidPolicyForm";
import type { UidPolicyFormValues } from "@/features/uid-policies/forms/UidPolicyForm";
import {
  loadUidPolicyCreateLookups,
  type UidPolicyCreateLookups,
} from "@/features/uid-policies/actions";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function UidPolicyCreateFormModal({
  locale,
  values,
}: {
  locale: Locale;
  values: UidPolicyFormValues;
}) {
  const [lookups, setLookups] = useState<QueryResult<UidPolicyCreateLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadUidPolicyCreateLookups().then((result) => {
      if (!cancelled) setLookups(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!lookups) {
    return (
      <p className="text-sm text-muted" role="status">
        {t(locale, "common.loading")}
      </p>
    );
  }

  if (!lookups.ok) {
    return <SectionFailure locale={locale} error={lookups.error} />;
  }

  return (
    <UidPolicyForm
      locale={locale}
      values={values}
      markingTypes={lookups.data.markingTypes}
      organizations={lookups.data.organizations}
      products={{ ok: true, data: [] }}
      modal
    />
  );
}
