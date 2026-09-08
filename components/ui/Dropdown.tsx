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

const SEARCH_THRESHOLD = 7;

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
  clearable = true,
  searchable,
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
  const hiddenRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = isControlled ? value : internalValue;
  const showSearch = searchable ?? options.length >= SEARCH_THRESHOLD;
  const placeholderLabel = placeholder ?? t(locale, "common.select");

  const selectedOption = useMemo(
    () => options.find((option) => option.value === selected),
    [options, selected],
  );

  const filtered = useMemo(() => {
    if (!showSearch || !query.trim()) return options;
    const needle = query.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(needle) ||
        option.value.toLowerCase().includes(needle) ||
        option.searchText?.toLowerCase().includes(needle),
    );
  }, [options, query, showSearch]);

  useEffect(() => {
    if (!open) return;
    function onDocumentClick(event: MouseEvent | globalThis.MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [open]);

  useEffect(() => {
    if (open && showSearch) {
      searchRef.current?.focus();
    }
  }, [open, showSearch]);

  useEffect(() => {
    if (hiddenRef.current) {
      hiddenRef.current.value = selected;
    }
  }, [selected]);

  function commit(next: string) {
    if (!isControlled) setInternalValue(next);
    if (hiddenRef.current) {
      hiddenRef.current.value = next;
    }
    onValueChange?.(next);
    setOpen(false);
    setQuery("");
  }

  function clearSelection(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    commit("");
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  const canClear = clearable && Boolean(selected) && !disabled;

  return (
    <div ref={rootRef} className={["dropdown", className].filter(Boolean).join(" ")}>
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
        <div className="dropdown-panel">
          {showSearch ? (
            <input
              ref={searchRef}
              type="search"
              className="field dropdown-search"
              value={query}
              placeholder={t(locale, "dropdown.search")}
              aria-label={t(locale, "dropdown.search")}
              onChange={(event) => setQuery(event.target.value)}
            />
          ) : null}
          <ul id={listboxId} role="listbox" className="dropdown-list" aria-labelledby={controlId}>
            {filtered.length ? (
              filtered.map((option) => (
                <li key={`${option.value}-${option.label}`} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={option.value === selected}
                    className="dropdown-option"
                    disabled={option.disabled}
                    onClick={() => {
                      if (!option.disabled) commit(option.value);
                    }}
                  >
                    {option.label}
                  </button>
                </li>
              ))
            ) : (
              <li className="dropdown-empty">{t(locale, "dropdown.noOptions")}</li>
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
