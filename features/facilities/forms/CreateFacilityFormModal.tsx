"use client";

import { useEffect, useState } from "react";
import { CreateFacilityForm } from "@/features/facilities/forms/CreateFacilityForm";
import {
  loadCreateFacilityLookups,
  type CreateFacilityLookups,
} from "@/features/facilities/forms/load-create-facility-lookups";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateFacilityFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateFacilityLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateFacilityLookups().then((result) => {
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
    <CreateFacilityForm
      locale={locale}
      organizations={lookups.data.organizations}
      regions={lookups.data.regions}
      modal
    />
  );
}
