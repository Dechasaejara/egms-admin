"use client";

import { useEffect, useState } from "react";
import { CreateOrganizationForm } from "@/features/organizations/forms/CreateOrganizationForm";
import {
  loadCreateOrganizationLookups,
  type CreateOrganizationLookups,
} from "@/features/organizations/forms/load-create-organization-lookups";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateOrganizationFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateOrganizationLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateOrganizationLookups().then((result) => {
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
    <CreateOrganizationForm
      locale={locale}
      regions={lookups.data.regions}
      organizationTypes={lookups.data.organizationTypes}
      modal
    />
  );
}
