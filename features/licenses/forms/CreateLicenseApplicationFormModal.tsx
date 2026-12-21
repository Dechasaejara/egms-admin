"use client";

import { useEffect, useState } from "react";
import { CreateLicenseApplicationForm } from "@/features/licenses/forms/CreateLicenseApplicationForm";
import {
  loadCreateLicenseApplicationLookups,
  type CreateLicenseApplicationLookups,
} from "@/features/licenses/forms/load-create-license-application-lookups";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateLicenseApplicationFormModal({
  locale,
}: {
  locale: Locale;
}) {
  const [lookups, setLookups] = useState<QueryResult<CreateLicenseApplicationLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateLicenseApplicationLookups().then((result) => {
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
    <CreateLicenseApplicationForm
      locale={locale}
      organizations={lookups.data.organizations}
      licenseTypes={lookups.data.licenseTypes}
      facilities={lookups.data.facilities}
      products={lookups.data.products}
      modal
    />
  );
}
