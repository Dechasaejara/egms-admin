"use client";

import { useMemo, useState } from "react";
import { Field } from "@/components/ui/Bilingual";
import { Dropdown } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";
import type { UidComponent } from "@/lib/api/types";

const TYPES = [
  "FIXED_TEXT",
  "ORGANIZATION_CODE",
  "PRODUCT_CODE",
  "MARKING_TYPE_CODE",
  "FACILITY_CODE",
  "DATE",
  "SEQUENCE",
  "CHECK_DIGIT",
] as const;

const TYPE_KEYS: Record<(typeof TYPES)[number], string> = {
  FIXED_TEXT: "uid.typeFixed",
  ORGANIZATION_CODE: "uid.typeOrg",
  PRODUCT_CODE: "uid.typeProduct",
  MARKING_TYPE_CODE: "uid.typeMarking",
  FACILITY_CODE: "uid.typeFacility",
  DATE: "uid.typeDate",
  SEQUENCE: "uid.typeSequence",
  CHECK_DIGIT: "uid.typeCheck",
};

function emptyComponent(position: number): UidComponent {
  return { position, type: "ORGANIZATION_CODE" };
}

export function UidComponentsEditor({
  locale,
  initial,
}: {
  locale: Locale;
  initial?: UidComponent[];
}) {
  const [components, setComponents] = useState<UidComponent[]>(
    initial?.length
      ? [...initial].sort((a, b) => a.position - b.position)
      : [
          emptyComponent(0),
          { position: 1, type: "PRODUCT_CODE" },
          {
            position: 2,
            type: "SEQUENCE",
            sequenceKey: "default",
            width: 8,
            paddingCharacter: "0",
          },
        ],
  );

  const json = useMemo(
    () =>
      JSON.stringify(
        components.map((item, index) => ({ ...item, position: index })),
        null,
        2,
      ),
    [components],
  );

  function update(index: number, patch: Partial<UidComponent>) {
    setComponents((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  }

  return (
    <div className="uid-components-editor space-y-3">
      <input type="hidden" name="componentsJson" value={json} />
      <p className="text-sm text-ink-soft">{t(locale, "uid.componentsHint")}</p>
      {components.map((component, index) => (
        <div key={index} className="uid-component-row page-panel">
          <div className="uid-component-row-head">
            <span className="uid-component-index">{index + 1}</span>
            <Button
              type="button"
              variant="ghost"
              className="text-sm"
              onClick={() =>
                setComponents((current) =>
                  current.filter((_, itemIndex) => itemIndex !== index),
                )
              }
            >
              {t(locale, "common.remove")}
            </Button>
          </div>
          <div className="page-form-grid">
            <Field label={t(locale, "common.type")}>
              <Dropdown
                locale={locale}
                searchable={false}
                clearable={false}
                value={component.type}
                onValueChange={(type) => update(index, { type })}
                options={TYPES.map((type) => ({
                  value: type,
                  label: t(locale, TYPE_KEYS[type]),
                }))}
              />
            </Field>
            {component.type === "FIXED_TEXT" ? (
              <Field label={t(locale, "uid.literalValue")}>
                <input
                  className="field"
                  value={component.literalValue ?? ""}
                  onChange={(event) =>
                    update(index, { literalValue: event.target.value })
                  }
                />
              </Field>
            ) : null}
            {component.type === "SEQUENCE" ? (
              <>
                <Field label={t(locale, "uid.sequenceKey")}>
                  <input
                    className="field"
                    value={component.sequenceKey ?? "default"}
                    onChange={(event) =>
                      update(index, { sequenceKey: event.target.value })
                    }
                  />
                </Field>
                <Field label={t(locale, "uid.width")}>
                  <input
                    className="field"
                    type="number"
                    min={1}
                    value={component.width ?? 8}
                    onChange={(event) =>
                      update(index, { width: Number(event.target.value) })
                    }
                  />
                </Field>
                <Field label={t(locale, "uid.padding")}>
                  <input
                    className="field"
                    value={component.paddingCharacter ?? "0"}
                    onChange={(event) =>
                      update(index, { paddingCharacter: event.target.value })
                    }
                  />
                </Field>
              </>
            ) : null}
            {component.type === "DATE" ? (
              <Field label={t(locale, "uid.dateFormat")}>
                <input
                  className="field"
                  value={component.dateFormat ?? "YYMMDD"}
                  onChange={(event) =>
                    update(index, { dateFormat: event.target.value })
                  }
                />
              </Field>
            ) : null}
            {component.type === "CHECK_DIGIT" ? (
              <Field label={t(locale, "uid.checksum")}>
                <input
                  className="field"
                  value={component.checksumAlgorithm ?? "MOD10"}
                  onChange={(event) =>
                    update(index, { checksumAlgorithm: event.target.value })
                  }
                />
              </Field>
            ) : null}
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        className="w-full sm:w-fit"
        onClick={() =>
          setComponents((current) => [...current, emptyComponent(current.length)])
        }
      >
        {t(locale, "uid.addComponent")}
      </Button>
    </div>
  );
}
