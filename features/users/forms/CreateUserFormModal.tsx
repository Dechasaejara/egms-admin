"use client";

import { useEffect, useState } from "react";
import type { Organization } from "@/lib/api/types";
import { CreateUserForm } from "@/features/users/forms/CreateUserForm";
import { loadCreateUserOrganizations } from "@/features/users/forms/load-create-user-orgs";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateUserFormModal({ locale }: { locale: Locale }) {
  const [organizations, setOrganizations] = useState<QueryResult<
    Organization[]
  > | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadCreateUserOrganizations().then((result) => {
      if (!cancelled) setOrganizations(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!organizations) {
    return (
      <p className="text-sm text-muted" role="status">
        {t(locale, "common.loading")}
      </p>
    );
  }

  if (!organizations.ok) {
    return <SectionFailure locale={locale} error={organizations.error} />;
  }

  return (
    <CreateUserForm locale={locale} organizations={organizations} modal />
  );
}
