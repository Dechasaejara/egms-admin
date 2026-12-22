"use client";

import { useEffect, useId, useRef, useState } from "react";
import { GridIcon } from "@/components/ui/data-grid/icons";
import { LoadingIndicator } from "@dechasaejara/react";
import { searchStampsAction } from "@/lib/actions/search";
import type { SearchHit } from "@/lib/api/types";
import { searchResultTitle } from "@/lib/search";
import { queryFailureMessage, t, type Locale } from "@/lib/i18n";

const MIN_QUERY = 2;
const DEBOUNCE_MS = 350;

export function CapDesignerStampSearch({
  locale,
  value,
  onValueChange,
  onSelect,
  onClear,
  busy,
}: {
  locale: Locale;
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (hit: SearchHit) => void;
  onClear: () => void;
  busy?: boolean;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [hits, setHits] = useState<SearchHit[]>([]);
  const requestRef = useRef(0);

  useEffect(() => {
    const trimmed = value.trim();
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
      const result = await searchStampsAction(trimmed, { limit: 20 });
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
  }, [value, locale]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const trimmed = value.trim();
  const showPanel = open && trimmed.length >= MIN_QUERY;

  function selectHit(hit: SearchHit) {
    setOpen(false);
    setHits([]);
    onValueChange(searchResultTitle(hit, locale));
    onSelect(hit);
  }

  return (
    <div
      ref={rootRef}
      className={`cap-designer-stamp-search${busy ? " is-loading" : ""}${showPanel ? " is-open" : ""}`}
    >
      <label className="cap-designer-stamp-search-field">
        <span className="sr-only">{t(locale, "designer.stampSearchLabel")}</span>
        <span className="cap-designer-stamp-search-icon" aria-hidden>
          <GridIcon name="search" />
        </span>
        <input
          className="cap-designer-stamp-search-input"
          type="search"
          value={value}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          placeholder={t(locale, "designer.stampPlaceholder")}
          onFocus={() => {
            if (trimmed.length >= MIN_QUERY) setOpen(true);
          }}
          onChange={(event) => {
            onValueChange(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && hits[0]) {
              event.preventDefault();
              selectHit(hits[0]);
            }
            if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {pending || busy ? (
          <span className="cap-designer-stamp-search-status" aria-hidden>
            <LoadingIndicator layout="compact" label="" />
          </span>
        ) : value ? (
          <button
            type="button"
            className="cap-designer-stamp-search-clear"
            aria-label={t(locale, "dropdown.clear")}
            onClick={() => {
              onValueChange("");
              setHits([]);
              setOpen(false);
              onClear();
            }}
          >
            <GridIcon name="close" />
          </button>
        ) : (
          <kbd className="cap-designer-stamp-search-hint">{t(locale, "designer.stampSearchHint")}</kbd>
        )}
      </label>

      {showPanel ? (
        <div id={listId} className="cap-designer-stamp-search-panel" role="listbox">
          {pending ? (
            <div className="cap-designer-stamp-search-panel-meta">
              <LoadingIndicator layout="compact" label={t(locale, "common.loading")} />
            </div>
          ) : null}
          {error ? (
            <p className="cap-designer-stamp-search-panel-meta is-error">{error}</p>
          ) : null}
          {!pending && !error && hits.length === 0 ? (
            <p className="cap-designer-stamp-search-panel-meta">{t(locale, "search.empty")}</p>
          ) : null}
          {!pending && !error && hits.length > 0 ? (
            <ul className="cap-designer-stamp-search-list">
              {hits.map((hit) => {
                const key = `${hit.category}-${hit.resourceId}`;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      className="cap-designer-stamp-search-item"
                      role="option"
                      aria-selected={false}
                      onClick={() => selectHit(hit)}
                    >
                      <span className="cap-designer-stamp-search-item-title">
                        {searchResultTitle(hit, locale)}
                      </span>
                      {hit.subtitle ? (
                        <span className="cap-designer-stamp-search-item-subtitle">
                          {hit.subtitle}
                        </span>
                      ) : null}
                      {hit.highlight ? (
                        <span className="cap-designer-stamp-search-item-match">
                          {hit.highlight}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
