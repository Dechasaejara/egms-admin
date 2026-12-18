"use client";

import Link from "next/link";
import { Button, Input } from "@dechasaejara/react";
import { useEffect, useId, useRef, useState } from "react";
import { GridIcon } from "@/components/ui/data-grid/icons";
import { unifiedSearchAction } from "@/lib/actions/search";
import type { SearchHit } from "@/lib/api/types";
import { t, queryFailureMessage, type Locale } from "@/lib/i18n";
import { groupSearchHits, searchResultHref, searchResultTitle } from "@/lib/search";
import { LoadingIndicator } from "@dechasaejara/react";

const MIN_QUERY = 2;
const DEBOUNCE_MS = 350;

function categoryLabel(locale: Locale, category: string) {
  const key = `search.categories.${category}`;
  const translated = t(locale, key);
  return translated === key ? category.replace(/_/g, " ") : translated;
}

export function GlobalSearch({ locale }: { locale: Locale }) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [hits, setHits] = useState<SearchHit[]>([]);
  const requestRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY) {
      setHits([]);
      setError(undefined);
      setPending(false);
      return;
    }

    const requestId = ++requestRef.current;
    setPending(true);
    setError(undefined);

    const timer = window.setTimeout(async () => {
      const result = await unifiedSearchAction(trimmed);
      if (requestId !== requestRef.current) return;
      setPending(false);
      if (!result.ok) {
        setHits([]);
        setError(queryFailureMessage(locale, result.error));
        return;
      }
      setHits(result.data);
      setOpen(true);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query, locale]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const trimmed = query.trim();
  const showPanel = open && trimmed.length >= MIN_QUERY;
  const groups = groupSearchHits(hits);
  const placeholder = t(locale, "search.placeholder");

  return (
    <div
      ref={rootRef}
      className="app-global-search agency-topbar-search"
      role="search"
    >
      <span className="app-global-search-leading" aria-hidden>
        <GridIcon name="search" />
      </span>

      <Input
        ref={inputRef}
        type="search"
        variant="subtle"
        size="sm"
        label={placeholder}
        classNames={{
          root: "app-global-search-field agency-field",
          label: "sr-only",
          input: "agency-topbar-search-input app-global-search-input",
        }}
        value={query}
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder}
        onFocus={() => {
          if (trimmed.length >= MIN_QUERY) setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
      />

      {query ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          iconOnly
          className="app-global-search-clear agency-topbar-search-trigger"
          aria-label={t(locale, "grid.clearSearch")}
          leadingIcon={<GridIcon name="close" />}
          onClick={() => {
            setQuery("");
            setHits([]);
            setOpen(false);
            inputRef.current?.focus();
          }}
        />
      ) : (
        <kbd className="app-global-search-kbd">{t(locale, "search.shortcut")}</kbd>
      )}

      {showPanel ? (
        <div id={listId} className="app-global-search-panel" role="listbox">
          {pending ? (
            <div className="app-global-search-loading">
              <LoadingIndicator layout="compact" label={t(locale, "common.loading")} />
            </div>
          ) : null}
          {error ? (
            <p className="app-global-search-meta app-global-search-error">{error}</p>
          ) : null}
          {!pending && !error && hits.length === 0 ? (
            <p className="app-global-search-meta">{t(locale, "search.empty")}</p>
          ) : null}
          {!pending && !error
            ? Array.from(groups.entries()).map(([category, items]) => (
                <section key={category} className="app-global-search-group">
                  <h3 className="app-global-search-group-title">
                    {categoryLabel(locale, category)}
                  </h3>
                  <ul className="app-global-search-list">
                    {items.map((hit) => {
                      const href = searchResultHref(hit);
                      const key = `${hit.category}-${hit.resourceId}`;
                      return (
                        <li key={key}>
                          <Link
                            href={href}
                            className="app-global-search-item"
                            role="option"
                            onClick={() => {
                              setOpen(false);
                              setQuery("");
                            }}
                          >
                            <span className="app-global-search-item-title">
                              {searchResultTitle(hit, locale)}
                            </span>
                            {hit.subtitle ? (
                              <span className="app-global-search-item-subtitle">
                                {hit.subtitle}
                              </span>
                            ) : null}
                            {hit.highlight ? (
                              <span className="app-global-search-item-match">{hit.highlight}</span>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}