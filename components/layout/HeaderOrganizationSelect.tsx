"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Organization } from "@/lib/api/types";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";
import { LoadingIndicator } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

function HeaderOrganizationSelectInner({
  locale,
  enabled,
  selectedOrganizationId,
}: {
  locale: Locale;
  enabled: boolean;
  selectedOrganizationId?: string;
}) {
  const searchParams = useSearchParams();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/organizations/header", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as Organization[];
        if (!cancelled && Array.isArray(data)) {
          setOrganizations(data);
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  if (!enabled) return null;
  if (!loaded) {
    return (
      <div className="app-header-org-loading">
        <LoadingIndicator layout="compact" size="sm" label={t(locale, "common.loading")} />
      </div>
    );
  }
  if (!organizations.length) return null;

  const fromUrl = searchParams.get("organizationId");
  const stored =
    !selectedOrganizationId || selectedOrganizationId === ALL_ORGANIZATIONS
      ? ALL_ORGANIZATIONS
      : selectedOrganizationId;
  const value = fromUrl || stored;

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

export function HeaderOrganizationSelect(props: {
  locale: Locale;
  enabled: boolean;
  selectedOrganizationId?: string;
}) {
  return (
    <Suspense fallback={null}>
      <HeaderOrganizationSelectInner {...props} />
    </Suspense>
  );
}
