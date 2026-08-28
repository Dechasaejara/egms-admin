"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { setOrganizationAction } from "@/lib/actions/organizations";
import { geoLabel } from "@/components/ui/Bilingual";
import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { t, type Locale } from "@/lib/i18n";
import type { Organization } from "@/lib/api/types";

function orgLabel(org: Organization, locale: Locale) {
  const name = geoLabel(
    { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
    locale,
  );
  return org.tin ? `${name} · ${org.tin}` : name;
}

function matchesQuery(org: Organization, query: string) {
  if (!query) return true;
  return [org.legalNameEn, org.legalNameAm, org.tradeNameEn, org.tradeNameAm, org.tin]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export function OrgSwitcher({
  locale,
  organization,
  organizations,
  allSelected,
}: {
  locale: Locale;
  organization: Organization | null;
  organizations: Organization[];
  allSelected: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const options = organizations.length
    ? organizations
    : organization
      ? [organization]
      : [];
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(
    () => options.filter((org) => matchesQuery(org, normalizedQuery)),
    [options, normalizedQuery],
  );
  const selectedLabel =
    allSelected || !organization
      ? t(locale, "app.allOrgs")
      : orgLabel(organization, locale);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function select(id: string) {
    const data = new FormData();
    data.set("organizationId", id);
    startTransition(async () => {
      await setOrganizationAction(data);
      setOpen(false);
      setQuery("");
    });
  }

  return (
    <div ref={rootRef} className="org-switcher header-switcher">
      <span className="header-switcher-label" id="egms-org-label">
        {t(locale, "common.organization")}
      </span>
      <button
        type="button"
        className="org-switcher-trigger"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-busy={pending}
        aria-labelledby="egms-org-label"
        disabled={pending}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="org-switcher-value">{selectedLabel}</span>
        <svg
          viewBox="0 0 24 24"
          className="org-switcher-caret"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M8 10l4 4 4-4" />
        </svg>
      </button>
      {open ? (
        <div className="org-switcher-panel" role="listbox" aria-label={t(locale, "app.switchOrg")}>
          <label className="sr-only" htmlFor="egms-org-search">
            {t(locale, "app.searchOrgs")}
          </label>
          <input
            ref={searchRef}
            id="egms-org-search"
            className="field org-switcher-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(locale, "app.searchOrgs")}
            autoComplete="off"
          />
          <div className="org-switcher-list">
            <button
              type="button"
              role="option"
              className="org-switcher-option"
              aria-selected={allSelected}
              disabled={pending}
              onClick={() => select(ALL_ORGS_VALUE)}
            >
              {t(locale, "app.allOrgs")}
            </button>
            {filtered.map((org) => (
              <button
                key={org.id}
                type="button"
                role="option"
                className="org-switcher-option"
                aria-selected={!allSelected && organization?.id === org.id}
                disabled={pending}
                onClick={() => select(org.id)}
              >
                {orgLabel(org, locale)}
              </button>
            ))}
            {!filtered.length ? (
              <p className="org-switcher-empty">{t(locale, "app.noOrgMatch")}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
