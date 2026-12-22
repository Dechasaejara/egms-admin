"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { VerificationScanPoint } from "@/features/verification/verification-analytics-normalize";
import { t, type Locale } from "@/lib/i18n";

const OSM_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function plottedPoints(points: VerificationScanPoint[]) {
  return points.filter(
    (point) =>
      typeof point.latitude === "number" &&
      typeof point.longitude === "number" &&
      Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude),
  );
}

function scanDetailHref(point: VerificationScanPoint, days: number) {
  return `/verification/analytics/scans/${encodeURIComponent(point.id)}?days=${days}`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value: string) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}

/**
 * Leaflet reads `window` at module load — import it only after mount.
 */
export function ScanLocationsMap({
  locale,
  points,
  days,
  focusId,
  linkToDetail = true,
  height = 320,
}: {
  locale: Locale;
  points: VerificationScanPoint[];
  days: number;
  focusId?: string;
  linkToDetail?: boolean;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const plotted = plottedPoints(points);

  useEffect(() => {
    if (!ready) return;
    const markers = plottedPoints(points);
    if (markers.length === 0) return;

    let cancelled = false;
    let map: LeafletMap | null = null;

    void (async () => {
      const leaflet = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      const el = containerRef.current;
      if (cancelled || !el) return;

      const L = leaflet.default;

      function markerIcon(active: boolean) {
        return L.divIcon({
          className: active
            ? "egms-scan-marker egms-scan-marker--active"
            : "egms-scan-marker",
          html: `<span class="egms-scan-marker-dot${active ? " egms-scan-marker-dot--active" : ""}"></span>`,
          iconSize: active ? [22, 22] : [14, 14],
          iconAnchor: active ? [11, 11] : [7, 7],
        });
      }

      map = L.map(el, {
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: OSM_ATTR,
        maxZoom: 18,
      }).addTo(map);

      const bounds = L.latLngBounds([]);
      for (const point of markers) {
        const active = Boolean(focusId && point.id === focusId);
        const marker = L.marker([point.latitude!, point.longitude!], {
          icon: markerIcon(active),
          zIndexOffset: active ? 500 : 0,
          title: [point.channel, point.result, point.identifier]
            .filter(Boolean)
            .join(" · "),
        }).addTo(map);

        const lines = [
          point.scannedAt,
          point.channel,
          point.result,
          point.identifier,
        ].filter(Boolean);
        const href = linkToDetail ? scanDetailHref(point, days) : null;
        const popupHtml = [
          ...lines.map((line) => `<div>${escapeHtml(String(line))}</div>`),
          href
            ? `<div class="egms-scan-marker-link"><a href="${escapeAttr(href)}">${escapeHtml(
                t(locale, "grid.view"),
              )}</a></div>`
            : "",
        ]
          .filter(Boolean)
          .join("");
        if (popupHtml) marker.bindPopup(popupHtml);

        bounds.extend([point.latitude!, point.longitude!]);
        if (active) marker.openPopup();
      }

      if (focusId) {
        const focus = markers.find((point) => point.id === focusId);
        if (focus) {
          map.setView([focus.latitude!, focus.longitude!], 14);
        } else if (bounds.isValid()) {
          map.fitBounds(bounds.pad(0.2));
        }
      } else if (bounds.isValid()) {
        map.fitBounds(bounds.pad(0.25), { maxZoom: 12 });
      }

      window.requestAnimationFrame(() => map?.invalidateSize());
    })();

    return () => {
      cancelled = true;
      map?.remove();
      map = null;
    };
  }, [ready, points, focusId, days, linkToDetail, locale]);

  if (!plotted.length) {
    return <p className="text-sm text-ink-soft">{t(locale, "verification.emptyMap")}</p>;
  }

  if (!ready) {
    return (
      <div
        className="egms-scan-map egms-scan-map--loading"
        style={{ height }}
        aria-hidden
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="egms-scan-map"
      style={{ height }}
      role="region"
      aria-label={t(locale, "verification.scanMap")}
    />
  );
}
