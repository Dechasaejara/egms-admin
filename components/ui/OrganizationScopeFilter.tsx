"use client";

import { Suspense, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { setOrganizationAction } from "@/lib/actions/organizations";
import { NavIcon } from "@/components/layout/NavIcon";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";

type OrganizationOption = {
  id: string;
  legalNameEn: string;
  legalNameAm?: string;
};

function OrganizationScopeFilterInner({
  locale,
  organizations,
  value = "",
  param = "organizationId",
  includeAll = false,
  alsoClear = [],
}: {
  locale: Locale;
  organizations: OrganizationOption[];
  value?: string;
  param?: string;
  includeAll?: boolean;
  alsoClear?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get(param);
  const selected =
    fromUrl && (includeAll || fromUrl !== ALL_ORGANIZATIONS) ? fromUrl : value;

  const onChange = useCallback(
    (organizationId: string) => {
      const next = organizationId || (includeAll ? ALL_ORGANIZATIONS : "");
      const formData = new FormData();
      formData.set("organizationId", next === ALL_ORGANIZATIONS ? "" : next);
      void setOrganizationAction(formData).then(() => {
        const params = new URLSearchParams(searchParams.toString());
        if (next === ALL_ORGANIZATIONS) {
          params.set(param, ALL_ORGANIZATIONS);
        } else if (next) {
          params.set(param, next);
        } else {
          params.delete(param);
        }
        params.delete("page");
        for (const key of alsoClear) {
          params.delete(key);
        }
        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname);
        router.refresh();
      });
    },
    [alsoClear, includeAll, param, pathname, router, searchParams],
  );

  return (
    <div className="org-scope">
      <span className="org-scope-mark" aria-hidden>
        <NavIcon name="org" />
      </span>
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        value={selected}
        onValueChange={onChange}
        required={!includeAll}
        clearable={false}
        placeholder={
          includeAll ? t(locale, "common.allOrganizations") : t(locale, "common.selectOrganization")
        }
        options={[
          ...(includeAll
            ? [{ value: ALL_ORGANIZATIONS, label: t(locale, "common.allOrganizations") }]
            : []),
          ...organizations.map((org) => ({
            value: org.id,
            label: geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale),
          })),
        ]}
      />
    </div>
  );
}

export function OrganizationScopeFilter(
  props: Parameters<typeof OrganizationScopeFilterInner>[0],
) {
  return (
    <Suspense fallback={null}>
      <OrganizationScopeFilterInner {...props} />
    </Suspense>
  );
}
