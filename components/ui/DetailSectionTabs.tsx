"use client";

import { useEffect, useRef, useState } from "react";
import { DETAIL_TAB_EVENT } from "@/components/ds-next/select-detail-tab";
import { TabRail } from "@/components/ui/TabRail";
import { t, type Locale } from "@/lib/i18n";

type Section = { id: string; label: string; count: number | null; icon: string | null };

const PANEL_SELECTOR =
  ":scope > .detail-panel, :scope > .agency-admin-detail-panel";

function readSections(main: HTMLElement): Section[] {
  const panels = Array.from(main.querySelectorAll<HTMLElement>(PANEL_SELECTOR));
  return panels.flatMap((panel, index) => {
    const label =
      panel.dataset.tabLabel?.trim() ||
      panel
        .querySelector(".detail-panel-title, .agency-section-title")
        ?.textContent?.trim();
    if (!label) return [];
    if (!panel.id) panel.id = `detail-section-${index + 1}`;
    const total = panel.querySelector<HTMLElement>(".agency-data-grid[data-total]")?.dataset.total;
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
  const root =
    nav?.closest(".agency-admin-detail, .detail-layout") ?? null;
  return (
    root?.querySelector<HTMLElement>(
      ".agency-admin-detail-stage, .detail-stage",
    ) ?? null
  );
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
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    const main = stageOf(anchorRef.current);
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

    const onSelect = (event: Event) => {
      const tabId = (event as CustomEvent<{ tabId?: string }>).detail?.tabId;
      if (!tabId) return;
      const next = readSections(main);
      const match =
        next.find((section) => section.id === tabId) ??
        next.find((section) => section.label === tabId);
      if (match) setActive(match.id);
    };
    window.addEventListener(DETAIL_TAB_EVENT, onSelect);

    return () => {
      mutations.disconnect();
      window.removeEventListener(DETAIL_TAB_EVENT, onSelect);
    };
  }, []);

  useEffect(() => {
    const main = stageOf(anchorRef.current);
    if (!main) return;
    const panels = Array.from(main.querySelectorAll<HTMLElement>(PANEL_SELECTOR));
    const switchable = sections.length >= 2;
    const current = active ?? sections[0]?.id ?? null;
    for (const panel of panels) {
      panel.hidden = switchable && panel.id !== current;
    }
  }, [active, sections]);

  const current = active ?? sections[0]?.id ?? null;

  return (
  <>
    <span ref={anchorRef} className="sr-only" aria-hidden />
    <TabRail
      activeId={current ?? ""}
      items={sections.map((section) => ({
        id: section.id,
        label: section.label,
        count: section.count,
        icon: section.icon,
        panelId: section.id,
      }))}
      ariaLabel={t(locale, "common.detailSections")}
      variant="detail-section"
      hidden={sections.length < 2}
      onSelect={setActive}
    />
  </>
  );
}
