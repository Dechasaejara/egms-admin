"use client";

import { useId, useState, type ReactNode } from "react";
import { t, type Locale } from "@/lib/i18n";

export type AccordionItem = {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
};

export function Accordion({
  items,
  locale,
  type = "single",
  defaultValue,
  className = "",
}: {
  items: AccordionItem[];
  locale?: Locale;
  type?: "single" | "multiple";
  defaultValue?: string | string[];
  className?: string;
}) {
  const groupId = useId();
  const [openIds, setOpenIds] = useState<string[]>(() => {
    if (defaultValue === undefined) {
      return type === "single" && items[0] ? [items[0].id] : [];
    }
    return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
  });

  function toggle(id: string) {
    setOpenIds((current) => {
      const isOpen = current.includes(id);
      if (type === "single") return isOpen ? [] : [id];
      return isOpen ? current.filter((item) => item !== id) : [...current, id];
    });
  }

  return (
    <div className={`accordion ${className}`.trim()}>
      {items.map((item) => {
        const open = openIds.includes(item.id);
        const panelId = `${groupId}-${item.id}-panel`;
        const titleText =
          typeof item.title === "string" ? item.title : item.id;
        const label = locale
          ? t(locale, open ? "app.collapseSection" : "app.expandSection", {
              name: titleText,
            })
          : undefined;

        return (
          <div key={item.id} className="accordion-item card">
            <h2 className="accordion-heading">
              <button
                type="button"
                className="accordion-trigger"
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={label}
                onClick={() => toggle(item.id)}
              >
                <span className="accordion-title">
                  {item.title}
                  {item.meta ? (
                    <span className="accordion-meta">{item.meta}</span>
                  ) : null}
                </span>
                <svg
                  viewBox="0 0 24 24"
                  className="accordion-chevron"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M8 10l4 4 4-4" />
                </svg>
              </button>
            </h2>
            {open ? (
              <div id={panelId} className="accordion-panel" role="region">
                {item.children}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
