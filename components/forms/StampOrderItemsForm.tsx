"use client";

import { useState } from "react";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { Button } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";
import type { Product, ReferenceItem } from "@/lib/api/types";

type Line = { productId: string; markingTypeId: string; requestedQty: string };

export function StampOrderItemsForm({
  locale,
  products,
  markingTypes,
}: {
  locale: Locale;
  products: Product[];
  markingTypes: ReferenceItem[];
}) {
  const [lines, setLines] = useState<Line[]>([
    { productId: "", markingTypeId: "", requestedQty: "" },
  ]);

  return (
    <div className="space-y-3">
      {lines.map((line, index) => (
        <Surface key={index} className="grid gap-3 sm:grid-cols-3">
          <input type="hidden" name={`items[${index}].productId`} value={line.productId} />
          <input type="hidden" name={`items[${index}].markingTypeId`} value={line.markingTypeId} />
          <input type="hidden" name={`items[${index}].requestedQty`} value={line.requestedQty} />
          <Field label={t(locale, "common.product")}>
            <Dropdown
              locale={locale}
              required
              value={line.productId}
              onValueChange={(productId) =>
                setLines((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, productId } : item,
                  ),
                )
              }
              placeholder={t(locale, "common.selectProduct")}
              options={products.map((product) => ({
                value: product.id,
                label: geoLabel(product, locale),
              }))}
            />
          </Field>
          <Field label={t(locale, "common.markingType")}>
            <Dropdown
              locale={locale}
              required
              value={line.markingTypeId}
              onValueChange={(markingTypeId) =>
                setLines((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, markingTypeId } : item,
                  ),
                )
              }
              placeholder={t(locale, "common.selectType")}
              options={markingTypes.map((type) => ({
                value: type.id,
                label: geoLabel(type, locale),
              }))}
            />
          </Field>
          <Field label={t(locale, "common.quantity")}>
            <input
              className="field"
              type="number"
              min={1}
              required
              value={line.requestedQty}
              onChange={(event) =>
                setLines((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, requestedQty: event.target.value }
                      : item,
                  ),
                )
              }
            />
          </Field>
          {lines.length > 1 ? (
            <Button
              type="button"
              variant="ghost"
              className="sm:col-span-3 sm:w-fit"
              onClick={() =>
                setLines((current) => current.filter((_, itemIndex) => itemIndex !== index))
              }
            >
              {t(locale, "common.remove")}
            </Button>
          ) : null}
        </Surface>
      ))}
      <Button
        type="button"
        variant="ghost"
        className="w-full sm:w-fit"
        onClick={() =>
          setLines((current) => [
            ...current,
            { productId: "", markingTypeId: "", requestedQty: "" },
          ])
        }
      >
        {t(locale, "common.addLine")}
      </Button>
    </div>
  );
}
