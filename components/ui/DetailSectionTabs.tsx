"use client";

import { useEffect, useRef, useState } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { t, type Locale } from "@/lib/i18n";

type Section = { id: string; label: string; count: number | null; icon: string | null };

function readSections(main: HTMLElement): Section[] {
  const panels = Array.from(main.querySelectorAll<HTMLElement>(":scope > .detail-panel"));
  return panels.flatMap((panel, index) => {
    const label =
      panel.dataset.tabLabel?.trim() ||
      panel.querySelector(".detail-panel-title")?.textContent?.trim();
    if (!label) return [];
    if (!panel.id) panel.id = `detail-section-${index + 1}`;
    const total = panel.querySelector<HTMLElement>(".data-grid[data-total]")?.dataset.total;
    return [
      {
        id: panel.id,
        label,
        count: total === undefined ? null : Number(total),
        icon: panel.dataset.tabIcon?.trim() || null,
      },
    ];
  });
}

function stageOf(nav: HTMLElement | null) {
  return nav?.closest(".detail-layout")?.querySelector<HTMLElement>(".detail-stage") ?? null;
}

function sameSections(a: Section[], b: Section[]) {
  return (
    a.length === b.length &&
    a.every(
      (s, i) =>
        s.id === b[i].id && s.label === b[i].label && s.count === b[i].count && s.icon === b[i].icon,
    )
  );
}

export function DetailSectionTabs() {
  const navRef = useRef<HTMLElement>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    const main = stageOf(navRef.current);
    if (!main) return;
    setLocale(document.documentElement.lang === "am" ? "am" : "en");

    const sync = () => {
      const next = readSections(main);
      setSections((current) => (sameSections(current, next) ? current : next));
      setActive((current) =>
        current && next.some((section) => section.id === current) ? current : (next[0]?.id ?? null),
      );
    };
    sync();

    const mutations = new MutationObserver(sync);
    mutations.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-total"],
    });
    return () => mutations.disconnect();
  }, []);

  useEffect(() => {
    const main = stageOf(navRef.current);
    if (!main) return;
    const panels = Array.from(main.querySelectorAll<HTMLElement>(":scope > .detail-panel"));
    const switchable = sections.length >= 2;
    const current = active ?? sections[0]?.id ?? null;
    for (const panel of panels) {
      panel.hidden = switchable && panel.id !== current;
    }
  }, [active, sections]);

  const current = active ?? sections[0]?.id ?? null;

  return (
    <nav
      ref={navRef}
      className="detail-tabs detail-section-tabs"
      aria-label={t(locale, "common.detailSections")}
      hidden={sections.length < 2}
    >
      <ul className="detail-tabs-list" role="tablist">
        {sections.map((section) => (
          <li key={section.id} role="presentation">
            <button
              type="button"
              className="detail-tab"
              role="tab"
              aria-selected={section.id === current}
              aria-controls={section.id}
              onClick={() => setActive(section.id)}
            >
              {section.icon ? <NavIcon name={section.icon} className="detail-tab-icon" /> : null}
              <span className="detail-tab-label">{section.label}</span>
              {section.count !== null ? (
                <span className="detail-tab-count">{section.count}</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
