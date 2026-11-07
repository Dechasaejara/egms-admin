"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Field } from "@/components/ui/Bilingual";
import { t, type Locale } from "@/lib/i18n";

export type DropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
  searchText?: string;
};

export function Dropdown({
  name,
  id,
  locale,
  options,
  placeholder,
  value,
  defaultValue = "",
  onValueChange,
  required = false,
  disabled = false,
  clearable,
  searchable = true,
  className,
  "aria-label": ariaLabel,
}: {
  name?: string;
  id?: string;
  locale: Locale;
  options: DropdownOption[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const listboxId = `${controlId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = isControlled ? value : internalValue;
  const canClear = (clearable ?? !required) && Boolean(selected) && !disabled;
  const placeholderLabel = placeholder ?? t(locale, "common.select");

  const selectedOption = useMemo(
    () => options.find((option) => option.value === selected),
    [options, selected],
  );

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const needle = query.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(needle) ||
        option.value.toLowerCase().includes(needle) ||
        option.searchText?.toLowerCase().includes(needle),
    );
  }, [options, query, searchable]);

  const selectable = useMemo(
    () => filtered.filter((option) => !option.disabled),
    [filtered],
  );

  useEffect(() => {
    if (!open) return;
    function onDocumentClick(event: MouseEvent | globalThis.MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        closePanel();
      }
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [open]);

  useEffect(() => {
    if (open && searchable) {
      searchRef.current?.focus();
    }
  }, [open, searchable]);

  useEffect(() => {
    if (hiddenRef.current) {
      hiddenRef.current.value = selected;
    }
  }, [selected]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
  }, [open, query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const active = listRef.current.querySelector('[data-active="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open, selectable.length]);

  function closePanel() {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }

  function commit(next: string) {
    if (!isControlled) setInternalValue(next);
    if (hiddenRef.current) {
      hiddenRef.current.value = next;
    }
    onValueChange?.(next);
    closePanel();
  }

  function clearSelection(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    commit("");
  }

  function moveActive(delta: number) {
    if (!selectable.length) return;
    setActiveIndex((current) => {
      const next = current + delta;
      if (next < 0) return selectable.length - 1;
      if (next >= selectable.length) return 0;
      return next;
    });
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(selectable.length - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const option = selectable[activeIndex];
      if (option) commit(option.value);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closePanel();
    }
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
    if (event.key === "Escape") {
      closePanel();
    }
  }

  const searchPlaceholder =
    options.length > 0
      ? t(locale, "dropdown.searchCount", { count: options.length })
      : t(locale, "dropdown.search");

  return (
    <div
      ref={rootRef}
      className={["dropdown", open ? "dropdown-open" : "", className].filter(Boolean).join(" ")}
    >
      {name ? (
        <input ref={hiddenRef} type="hidden" name={name} value={selected} readOnly />
      ) : null}
      {required ? (
        <input
          className="dropdown-validator"
          tabIndex={-1}
          aria-hidden
          value={selected}
          required
          readOnly
          onChange={() => undefined}
        />
      ) : null}
      <div className="dropdown-control">
        <button
          type="button"
          id={controlId}
          className="dropdown-trigger"
          disabled={disabled}
          aria-label={ariaLabel ?? placeholderLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => {
            if (disabled) return;
            setOpen((current) => !current);
          }}
          onKeyDown={onTriggerKeyDown}
        >
          <span
            className={[
              "dropdown-value",
              selectedOption ? "" : "dropdown-placeholder",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {selectedOption?.label ?? placeholderLabel}
          </span>
          <svg
            className="dropdown-caret"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
              clipRule="evenodd"
            />
          </svg>
        </button>
        {canClear ? (
          <button
            type="button"
            className="dropdown-clear"
            aria-label={t(locale, "dropdown.clear")}
            onClick={clearSelection}
          >
            ×
          </button>
        ) : null}
      </div>
      {open ? (
        <div className="dropdown-panel" onKeyDown={onPanelKeyDown}>
          {searchable ? (
            <div className="dropdown-search-wrap">
              <input
                ref={searchRef}
                type="search"
                className="field dropdown-search"
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          ) : null}
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            className="dropdown-list"
            aria-labelledby={controlId}
            tabIndex={-1}
          >
            {filtered.length ? (
              filtered.map((option) => {
                const selectableIndex = selectable.findIndex(
                  (entry) => entry.value === option.value,
                );
                const isActive =
                  selectableIndex >= 0 && selectableIndex === activeIndex;
                return (
                  <li key={`${option.value}-${option.label}`} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={option.value === selected}
                      data-active={isActive ? "true" : undefined}
                      className={[
                        "dropdown-option",
                        isActive ? "dropdown-option-active" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      disabled={option.disabled}
                      onMouseEnter={() => {
                        if (selectableIndex >= 0) setActiveIndex(selectableIndex);
                      }}
                      onClick={() => {
                        if (!option.disabled) commit(option.value);
                      }}
                    >
                      {option.label}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="dropdown-empty">
                {options.length
                  ? t(locale, "dropdown.noResults")
                  : t(locale, "dropdown.noOptions")}
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function DropdownField({
  label,
  ...props
}: {
  label: string;
} & Parameters<typeof Dropdown>[0]) {
  return (
    <Field label={label}>
      <Dropdown {...props} />
    </Field>
  );
}

export function dropdownOptionsFrom<T>(
  items: T[],
  map: (item: T) => DropdownOption | null | undefined,
) {
  return items
    .map(map)
    .filter((option): option is DropdownOption => Boolean(option?.value !== undefined));
}
