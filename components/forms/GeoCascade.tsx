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
import { LoadingIndicator } from "@dechasaejara/react";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { SectionFailure } from "@/components/ui/QueryState";

export function GeoCascade({
  regions,
  locale,
  required = true,
}: {
  regions: GeoNode[];
  locale: Locale;
  required?: boolean;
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
  }, [regionId, locale]);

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
  }, [zoneId, locale]);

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
  }, [woredaId, locale]);

  return (
    <FormGrid className={MODAL_FORM_GRID_CLASS}>
      {pending ? (
        <FormGridRow>
          <LoadingIndicator layout="compact" size="sm" label={t(locale, "common.loading")} />
        </FormGridRow>
      ) : null}
      {error ? (
        <FormGridRow>
          <SectionFailure locale={locale} message={error} />
        </FormGridRow>
      ) : null}
      <FormGridItem span={6}>
        <Select
          locale={locale}
          name="regionId"
          label={t(locale, "common.region")}
          placeholder={t(locale, "common.selectRegion")}
          value={regionId}
          onChange={setRegionId}
          nodes={regions}
          disabled={false}
          required={required}
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <Select
          locale={locale}
          name="zoneId"
          label={t(locale, "common.zone")}
          placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectZone")}
          value={zoneId}
          onChange={setZoneId}
          nodes={zones}
          disabled={!regionId || pending}
          required={required}
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <Select
          locale={locale}
          name="woredaId"
          label={t(locale, "common.woreda")}
          placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectWoreda")}
          value={woredaId}
          onChange={setWoredaId}
          nodes={woredas}
          disabled={!zoneId || pending}
          required={required}
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <Select
          locale={locale}
          name="kebeleId"
          label={t(locale, "common.kebele")}
          placeholder={pending ? t(locale, "common.loading") : t(locale, "common.selectKebele")}
          value={kebeleId}
          onChange={setKebeleId}
          nodes={kebeles}
          disabled={!woredaId || pending}
          required={required}
        />
      </FormGridItem>
    </FormGrid>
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
  required = false,
}: {
  locale: Locale;
  name: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  nodes: GeoNode[];
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <DropdownField
      locale={locale}
      name={name}
      label={label}
      required={required}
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
