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
}: {
  locale: Locale;
  organizations: OrganizationOption[];
  value?: string;
  param?: string;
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
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [param, pathname, router, searchParams],
  );

  return (
    <div className="w-full min-w-[min(100%,16rem)] sm:w-64">
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        value={value}
        onValueChange={onChange}
        clearable={false}
        required
        placeholder={t(locale, "common.selectOrganization")}
        options={organizations.map((org) => ({
          value: org.id,
          label: geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale),
        }))}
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
