"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { t, type Locale } from "@/lib/i18n";

export type DateFieldMode = "date" | "datetime";

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

type Cell = {
  year: number;
  month: number;
  day: number;
  outside: boolean;
};

const ADDIS = "Africa/Addis_Ababa";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function dateStamp(year: number, month: number, day: number) {
  return year * 10000 + month * 100 + day;
}

function parseValue(value: string): Parts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  if (hour > 23 || minute > 59) return null;
  return { year, month, day, hour, minute };
}

function formatValue(parts: Parts, mode: DateFieldMode) {
  const date = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
  if (mode === "date") return date;
  return `${date}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

function addisNow(): Parts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ADDIS,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
  };
}

function shiftMonth(year: number, month: number, delta: number) {
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  return { year: nextYear, month: index - nextYear * 12 + 1 };
}

function addDays(parts: Parts, days: number): Parts {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return {
    ...parts,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function localeTag(locale: Locale) {
  return locale === "am" ? "am-ET" : "en-GB";
}

function monthLabel(year: number, month: number, locale: Locale) {
  return new Intl.DateTimeFormat(localeTag(locale), {
    calendar: "gregory",
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function displayLabel(parts: Parts, mode: DateFieldMode, locale: Locale) {
  const date = new Intl.DateTimeFormat(localeTag(locale), {
    calendar: "gregory",
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day)));
  if (mode === "date") return date;
  return `${date} · ${pad(parts.hour)}:${pad(parts.minute)}`;
}

function dayLabel(year: number, month: number, day: number, locale: Locale) {
  return new Intl.DateTimeFormat(localeTag(locale), {
    calendar: "gregory",
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function weekdayLabels(locale: Locale) {
  const formatter = new Intl.DateTimeFormat(localeTag(locale), {
    calendar: "gregory",
    timeZone: "UTC",
    weekday: locale === "am" ? "narrow" : "short",
  });
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(Date.UTC(2023, 0, 1 + index))),
  );
}

function buildCells(year: number, month: number): Cell[] {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const count = daysInMonth(year, month);
  const previous = shiftMonth(year, month, -1);
  const previousCount = daysInMonth(previous.year, previous.month);
  const cells: Cell[] = [];
  for (let index = 0; index < first; index += 1) {
    cells.push({
      year: previous.year,
      month: previous.month,
      day: previousCount - first + index + 1,
      outside: true,
    });
  }
  for (let day = 1; day <= count; day += 1) {
    cells.push({ year, month, day, outside: false });
  }
  const next = shiftMonth(year, month, 1);
  let day = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ year: next.year, month: next.month, day, outside: true });
    day += 1;
  }
  return cells;
}

function dayKey(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function DateField({
  locale,
  name,
  id,
  mode = "date",
  value,
  defaultValue = "",
  onValueChange,
  required = false,
  disabled = false,
  min,
  max,
  placeholder,
  clearable,
}: {
  locale: Locale;
  name?: string;
  id?: string;
  mode?: DateFieldMode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  placeholder?: string;
  clearable?: boolean;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const panelId = `${controlId}-panel`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;
  const selected = useMemo(() => parseValue(current), [current]);
  const today = useMemo(() => addisNow(), []);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selected?.year ?? today.year);
  const [viewMonth, setViewMonth] = useState(selected?.month ?? today.month);
  const [box, setBox] = useState({ top: 0, left: 0, width: 328 });
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const canClear = (clearable ?? !required) && Boolean(current) && !disabled;
  const placeholderLabel =
    placeholder ??
    t(locale, mode === "datetime" ? "common.dateField.placeholderDateTime" : "common.dateField.placeholder");
  const minParts = min ? parseValue(min) : null;
  const maxParts = max ? parseValue(max) : null;
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const cells = useMemo(() => buildCells(viewYear, viewMonth), [viewYear, viewMonth]);

  function openPanel() {
    if (disabled) return;
    const base = selected ?? addisNow();
    setViewYear(base.year);
    setViewMonth(base.month);
    const trigger = triggerRef.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(328, window.innerWidth - 16);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
      setBox({ top: rect.bottom + 6, left, width });
    }
    setPortalHost(trigger?.closest("dialog") ?? document.body);
    setOpen(true);
  }

  function commit(next: string) {
    if (!isControlled) setInternal(next);
    onValueChange?.(next);
  }

  function close(focusTrigger = true) {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }

  useLayoutEffect(() => {
    if (!open) return;
    function update() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(328, window.innerWidth - 16);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
      const panelHeight = panelRef.current?.offsetHeight ?? 360;
      const below = window.innerHeight - rect.bottom;
      const top =
        below < panelHeight + 12 && rect.top > below
          ? Math.max(8, rect.top - panelHeight - 6)
          : rect.bottom + 6;
      setBox({ top, left, width });
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, viewYear, viewMonth, current, mode]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const focusedOnOpen = useRef(false);
  useEffect(() => {
    if (!open) {
      focusedOnOpen.current = false;
      return;
    }
    if (focusedOnOpen.current) return;
    focusedOnOpen.current = true;
    const base = selected ?? addisNow();
    document.getElementById(`${panelId}-day-${dayKey(base.year, base.month, base.day)}`)?.focus();
  }, [open, panelId, selected]);

  function blocked(cell: { year: number; month: number; day: number }) {
    const stamp = dateStamp(cell.year, cell.month, cell.day);
    if (minParts && stamp < dateStamp(minParts.year, minParts.month, minParts.day)) return true;
    if (maxParts && stamp > dateStamp(maxParts.year, maxParts.month, maxParts.day)) return true;
    return false;
  }

  function chooseDay(cell: Cell) {
    if (blocked(cell)) return;
    const base = selected ?? { ...today, year: cell.year, month: cell.month, day: cell.day };
    const next = { ...base, year: cell.year, month: cell.month, day: cell.day };
    commit(formatValue(next, mode));
    setViewYear(cell.year);
    setViewMonth(cell.month);
    if (mode === "date") close();
  }

  function setTime(hour: number, minute: number) {
    const base = selected ?? today;
    commit(formatValue({ ...base, hour, minute }, "datetime"));
  }

  function applyToday() {
    const now = addisNow();
    commit(formatValue(now, mode));
    setViewYear(now.year);
    setViewMonth(now.month);
    if (mode === "date") close();
  }

  function moveFocus(from: string, days: number) {
    const parsed = parseValue(from);
    if (!parsed) return;
    const next = addDays(parsed, days);
    if (blocked(next)) return;
    setViewYear(next.year);
    setViewMonth(next.month);
    requestAnimationFrame(() => {
      document.getElementById(`${panelId}-day-${dayKey(next.year, next.month, next.day)}`)?.focus();
    });
  }

  function onDayKey(event: ReactKeyboardEvent<HTMLButtonElement>, cell: Cell) {
    const key = dayKey(cell.year, cell.month, cell.day);
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveFocus(key, -1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveFocus(key, 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(key, -7);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(key, 7);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      const shifted = shiftMonth(viewYear, viewMonth, event.shiftKey ? -12 : -1);
      setViewYear(shifted.year);
      setViewMonth(shifted.month);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      const shifted = shiftMonth(viewYear, viewMonth, event.shiftKey ? 12 : 1);
      setViewYear(shifted.year);
      setViewMonth(shifted.month);
    } else if (event.key === "Home") {
      event.preventDefault();
      document.getElementById(`${panelId}-day-${dayKey(viewYear, viewMonth, 1)}`)?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = daysInMonth(viewYear, viewMonth);
      document.getElementById(`${panelId}-day-${dayKey(viewYear, viewMonth, last)}`)?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseDay(cell);
    }
  }

  function onTriggerKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPanel();
    }
  }

  const previous = shiftMonth(viewYear, viewMonth, -1);
  const next = shiftMonth(viewYear, viewMonth, 1);
  const shown = selected ? displayLabel(selected, mode, locale) : "";

  const panel = open ? (
    <div
      ref={panelRef}
      id={panelId}
      className="date-field-panel"
      role="dialog"
      aria-modal="false"
      aria-label={t(locale, "common.dateField.calendar")}
      style={{ top: box.top, left: box.left, width: box.width }}
    >
      <div className="date-field-head">
        <button
          type="button"
          className="date-field-nav"
          aria-label={t(locale, "common.dateField.previousMonth")}
          onClick={() => {
            setViewYear(previous.year);
            setViewMonth(previous.month);
          }}
        >
          <Chevron direction="prev" />
        </button>
        <p className="date-field-month">{monthLabel(viewYear, viewMonth, locale)}</p>
        <button
          type="button"
          className="date-field-nav"
          aria-label={t(locale, "common.dateField.nextMonth")}
          onClick={() => {
            setViewYear(next.year);
            setViewMonth(next.month);
          }}
        >
          <Chevron direction="next" />
        </button>
      </div>
      <div className="date-field-weekdays" aria-hidden>
        {weekdays.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>
      <div className="date-field-grid" role="grid">
        {cells.map((cell) => {
          const key = dayKey(cell.year, cell.month, cell.day);
          const isSelected =
            selected?.year === cell.year &&
            selected.month === cell.month &&
            selected.day === cell.day;
          const isToday =
            today.year === cell.year && today.month === cell.month && today.day === cell.day;
          const isBlocked = blocked(cell);
          return (
            <button
              key={key}
              id={`${panelId}-day-${key}`}
              type="button"
              className="date-field-day"
              role="gridcell"
              data-outside={cell.outside ? "true" : undefined}
              data-today={isToday ? "true" : undefined}
              aria-selected={isSelected}
              aria-label={dayLabel(cell.year, cell.month, cell.day, locale)}
              disabled={isBlocked}
              onClick={() => chooseDay(cell)}
              onKeyDown={(event) => onDayKey(event, cell)}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
      {mode === "datetime" ? (
        <div className="date-field-time">
          <label>
            <span>{t(locale, "common.dateField.hour")}</span>
            <select
              className="field"
              value={selected?.hour ?? today.hour}
              onChange={(event) => setTime(Number(event.target.value), selected?.minute ?? today.minute)}
            >
              {Array.from({ length: 24 }, (_, hour) => (
                <option key={hour} value={hour}>
                  {pad(hour)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t(locale, "common.dateField.minute")}</span>
            <select
              className="field"
              value={selected?.minute ?? today.minute}
              onChange={(event) => setTime(selected?.hour ?? today.hour, Number(event.target.value))}
            >
              {Array.from({ length: 60 }, (_, minute) => (
                <option key={minute} value={minute}>
                  {pad(minute)}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      <div className="date-field-foot">
        <button type="button" className="btn btn-ghost btn-sm" onClick={applyToday}>
          {t(locale, "common.dateField.today")}
        </button>
        {canClear ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              commit("");
              close();
            }}
          >
            {t(locale, "common.dateField.clear")}
          </button>
        ) : null}
        {mode === "datetime" ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => close()}>
            {t(locale, "common.dateField.done")}
          </button>
        ) : null}
      </div>
    </div>
  ) : null;

  return (
    <div className="date-field" ref={rootRef}>
      <input
        ref={triggerRef}
        id={controlId}
        className="field date-field-input"
        readOnly
        disabled={disabled}
        required={required}
        value={shown}
        placeholder={placeholderLabel}
        autoComplete="off"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={openPanel}
        onKeyDown={onTriggerKey}
      />
      <span className="date-field-icon" aria-hidden>
        <CalendarIcon />
      </span>
      {name ? <input type="hidden" name={name} value={current} /> : null}
      {panel && portalHost ? createPortal(panel, portalHost) : null}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M8 3.5v3M16 3.5v3M3.5 10h17" strokeLinecap="round" />
    </svg>
  );
}

function Chevron({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d={direction === "prev" ? "M14.5 6.5 9 12l5.5 5.5" : "M9.5 6.5 15 12l-5.5 5.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
