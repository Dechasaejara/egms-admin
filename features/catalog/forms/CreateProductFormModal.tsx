"use client";

import { useEffect, useState } from "react";
import { CreateProductForm } from "@/features/catalog/forms/CreateProductForm";
import {
  loadCreateProductLookups,
  type CreateProductLookups,
} from "@/features/catalog/forms/load-create-product-lookups";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateProductLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateProductLookups().then((result) => {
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
    <CreateProductForm
      locale={locale}
      organizations={lookups.data.organizations}
      categories={lookups.data.categories}
      units={lookups.data.units}
      modal
    />
  );
}
