"use client";

import { useEffect, useState } from "react";
import {
  loadKebelesAction,
  loadWoredasAction,
  loadZonesAction,
} from "@/lib/actions/geo";
import type { GeoNode } from "@/lib/api/types";
import { t, queryFailureMessage, type Locale } from "@/lib/i18n";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { LoadingIndicator } from "@/components/ui/Feedback";
import { SectionFailure } from "@/components/ui/QueryState";

export function GeoCascade({
  regions,
  locale,
}: {
  regions: GeoNode[];
  locale: Locale;
}) {
  const [regionId, setRegionId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [woredaId, setWoredaId] = useState("");
  const [kebeleId, setKebeleId] = useState("");
  const [zones, setZones] = useState<GeoNode[]>([]);
  const [woredas, setWoredas] = useState<GeoNode[]>([]);
  const [kebeles, setKebeles] = useState<GeoNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setZoneId("");
    setWoredaId("");
    setKebeleId("");
    setWoredas([]);
    setKebeles([]);
    if (!regionId) {
      setZones([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setPending(true);
    loadZonesAction(regionId).then((result) => {
      if (cancelled) return;
      setPending(false);
      if (result.ok) {
        setZones(result.data);
        setError(null);
      } else {
        setZones([]);
        setError(queryFailureMessage(locale, result.error));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [regionId]);

  useEffect(() => {
    setWoredaId("");
    setKebeleId("");
    setKebeles([]);
    if (!zoneId) {
      setWoredas([]);
      return;
    }
    let cancelled = false;
    setPending(true);
    loadWoredasAction(zoneId).then((result) => {
      if (cancelled) return;
      setPending(false);
      if (result.ok) {
        setWoredas(result.data);
        setError(null);
      } else {
        setWoredas([]);
        setError(queryFailureMessage(locale, result.error));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [zoneId]);

  useEffect(() => {
    setKebeleId("");
    if (!woredaId) {
      setKebeles([]);
      return;
    }
    let cancelled = false;
    setPending(true);
    loadKebelesAction(woredaId).then((result) => {
      if (cancelled) return;
      setPending(false);
      if (result.ok) {
        setKebeles(result.data);
        setError(null);
      } else {
        setKebeles([]);
        setError(queryFailureMessage(locale, result.error));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [woredaId]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pending ? (
        <div className="sm:col-span-2">
          <LoadingIndicator layout="compact" size="sm" label={t(locale, "common.loading")} />
        </div>
      ) : null}
      {error ? (
        <div className="sm:col-span-2">
          <SectionFailure locale={locale} message={error} />
        </div>
      ) : null}
      <Select
        locale={locale}
        name="regionId"
        label={t(locale, "common.region")}
        placeholder={t(locale, "common.selectRegion")}
        value={regionId}
        onChange={setRegionId}
        nodes={regions}
        disabled={false}
      />
      <Select
        locale={locale}
        name="zoneId"
        label={t(locale, "common.zone")}
        placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectZone")}
        value={zoneId}
        onChange={setZoneId}
        nodes={zones}
        disabled={!regionId || pending}
      />
      <Select
        locale={locale}
        name="woredaId"
        label={t(locale, "common.woreda")}
        placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectWoreda")}
        value={woredaId}
        onChange={setWoredaId}
        nodes={woredas}
        disabled={!zoneId || pending}
      />
      <Select
        locale={locale}
        name="kebeleId"
        label={t(locale, "common.kebele")}
        placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectKebele")}
        value={kebeleId}
        onChange={setKebeleId}
        nodes={kebeles}
        disabled={!woredaId || pending}
      />
    </div>
  );
}

function Select({
  locale,
  name,
  label,
  placeholder,
  value,
  onChange,
  nodes,
  disabled = false,
}: {
  locale: Locale;
  name: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  nodes: GeoNode[];
  disabled?: boolean;
}) {
  return (
    <DropdownField
      locale={locale}
      name={name}
      label={label}
      required
      disabled={disabled}
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      options={nodes.map((node) => ({
        value: node.id,
        label: geoLabel(node, locale),
      }))}
    />
  );
}
