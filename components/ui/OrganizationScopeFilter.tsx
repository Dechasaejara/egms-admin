"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { setOrganizationAction } from "@/lib/actions/organizations";
import { NavIcon } from "@/components/layout/NavIcon";
import { geoLabel } from "@/components/ui/Bilingual";
import { Dropdown } from "@/components/ui/Dropdown";
import { Spinner } from "@/components/ui/Feedback";
import { useSetOrganizationScopeListLoading } from "@/components/ui/OrganizationScopeTransition";
import { t, type Locale } from "@/lib/i18n";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";

function OrganizationScopeFilterSkeleton({ locale }: { locale: Locale }) {
  return (
    <div className="org-scope org-scope--page org-scope--loading" aria-busy="true" aria-live="polite">
      <span className="org-scope-mark" aria-hidden>
        <Spinner className="spinner spinner-sm" />
      </span>
      <div className="org-scope-body">
        <div className="org-scope-head">
          <div className="org-scope-titles">
            <span className="org-scope-skeleton-line org-scope-skeleton-line--title" aria-hidden />
            <span className="org-scope-skeleton-line org-scope-skeleton-line--hint" aria-hidden />
          </div>
        </div>
        <span className="org-scope-skeleton-line org-scope-skeleton-line--value" aria-hidden />
      </div>
      <ScopeLoadingLabel locale={locale} messageKey="common.loading" />
    </div>
  );
}

function ScopeLoadingLabel({
  locale,
  messageKey,
}: {
  locale: Locale;
  messageKey: "common.loading" | "orgScope.updatingList";
}) {
  return <span className="sr-only">{t(locale, messageKey)}</span>;
}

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
  const [isPending, startTransition] = useTransition();
  const [scopeSaving, setScopeSaving] = useState(false);
  const setScopeListLoading = useSetOrganizationScopeListLoading();
  const loading = scopeSaving || isPending;
  const titleId = useId();
  const hintId = useId();
  const fromUrl = searchParams.get(param);
  const selected =
    fromUrl && (includeAll || fromUrl !== ALL_ORGANIZATIONS) ? fromUrl : value;

  const options = useMemo(
    () => [
      ...(includeAll
        ? [{ value: ALL_ORGANIZATIONS, label: t(locale, "common.allOrganizations") }]
        : []),
      ...organizations.map((org) => ({
        value: org.id,
        label: geoLabel({ nameEn: org.legalNameEn, nameAm: org.legalNameAm }, locale),
        searchText: [org.legalNameEn, org.legalNameAm].filter(Boolean).join(" "),
      })),
    ],
    [includeAll, locale, organizations],
  );

  const orgCount = organizations.length;
  const showRegistryCount = orgCount > 1;

  useEffect(() => {
    if (isPending) return;
    setScopeSaving(false);
    setScopeListLoading?.(false);
  }, [isPending, setScopeListLoading]);

  useEffect(() => {
    return () => {
      setScopeSaving(false);
      setScopeListLoading?.(false);
    };
  }, [setScopeListLoading]);

  const onChange = useCallback(
    (organizationId: string) => {
      const next = organizationId || (includeAll ? ALL_ORGANIZATIONS : "");
      if (next === selected) return;
      setScopeListLoading?.(true);
      setScopeSaving(true);
      const formData = new FormData();
      formData.set("organizationId", next === ALL_ORGANIZATIONS ? "" : next);
      void setOrganizationAction(formData)
        .then(() => {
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
          startTransition(() => {
            router.push(query ? `${pathname}?${query}` : pathname);
          });
        })
        .catch(() => {
          setScopeSaving(false);
          setScopeListLoading?.(false);
        });
    },
    [
      alsoClear,
      includeAll,
      param,
      pathname,
      router,
      searchParams,
      selected,
      setScopeListLoading,
      startTransition,
    ],
  );

  return (
    <div
      className={`org-scope org-scope--page${loading ? " org-scope--loading" : ""}`}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={hintId}
      aria-busy={loading}
      aria-live={loading ? "polite" : undefined}
    >
      <span className="org-scope-mark" aria-hidden>
        {loading ? <Spinner className="spinner spinner-sm" /> : <NavIcon name="org" />}
      </span>
      <div className="org-scope-body">
        <div className="org-scope-head">
          <div className="org-scope-titles">
            <span id={titleId} className="org-scope-title">
              {t(locale, "app.currentOrg")}
            </span>
            <span id={hintId} className="org-scope-hint">
              {t(locale, "orgScope.pageHint")}
            </span>
          </div>
          {showRegistryCount ? (
            <span className="org-scope-count" title={t(locale, "app.searchOrgs")}>
              {t(locale, "orgScope.registryCount", { count: orgCount })}
            </span>
          ) : null}
        </div>
        <Dropdown
          locale={locale}
          value={selected}
          onValueChange={onChange}
          required={!includeAll}
          clearable={false}
          disabled={loading}
          aria-label={t(locale, "app.switchOrg")}
          placeholder={
            includeAll ? t(locale, "common.allOrganizations") : t(locale, "common.selectOrganization")
          }
          options={options}
        />
      </div>
      {loading ? <ScopeLoadingLabel locale={locale} messageKey="orgScope.updatingList" /> : null}
    </div>
  );
}

export function OrganizationScopeFilter(
  props: Parameters<typeof OrganizationScopeFilterInner>[0],
) {
  return (
    <Suspense fallback={<OrganizationScopeFilterSkeleton locale={props.locale} />}>
      <OrganizationScopeFilterInner {...props} />
    </Suspense>
  );
}
