"use client";

import { Suspense, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";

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

  const onChange = useCallback(
    (organizationId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (organizationId) {
        params.set(param, organizationId);
      } else {
        params.delete(param);
      }
      params.delete("page");
      for (const key of alsoClear) {
        params.delete(key);
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [alsoClear, param, pathname, router, searchParams],
  );

  return (
    <div className="w-full min-w-[min(100%,16rem)] sm:w-64">
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        value={value}
        onValueChange={onChange}
        required={!includeAll}
        placeholder={
          includeAll ? t(locale, "common.allOrganizations") : t(locale, "common.selectOrganization")
        }
        options={[
          ...(includeAll
            ? [{ value: "", label: t(locale, "common.allOrganizations") }]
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
