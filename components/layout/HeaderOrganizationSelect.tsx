"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Organization } from "@/lib/api/types";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";
import type { Locale } from "@/lib/i18n";

function HeaderOrganizationSelectInner({
  locale,
  organizations,
  selectedOrganizationId,
}: {
  locale: Locale;
  organizations: Organization[];
  selectedOrganizationId?: string;
}) {
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get("organizationId");
  const stored =
    !selectedOrganizationId || selectedOrganizationId === ALL_ORGANIZATIONS
      ? ALL_ORGANIZATIONS
      : selectedOrganizationId;
  const value = fromUrl || stored;

  if (!organizations.length) return null;

  return (
    <div className="app-header-org">
      <OrganizationScopeFilter
        locale={locale}
        organizations={organizations}
        value={value}
        includeAll
      />
    </div>
  );
}

export function HeaderOrganizationSelect(
  props: {
    locale: Locale;
    organizations: Organization[];
    selectedOrganizationId?: string;
  },
) {
  return (
    <Suspense fallback={null}>
      <HeaderOrganizationSelectInner {...props} />
    </Suspense>
  );
}
