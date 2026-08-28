"use client";

import { useState } from "react";
import { Field, geoLabel } from "@/components/ui/Bilingual";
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
        <div key={index} className="card card-ledger grid gap-3 p-4 sm:grid-cols-3">
          <input type="hidden" name={`items[${index}].productId`} value={line.productId} />
          <input type="hidden" name={`items[${index}].markingTypeId`} value={line.markingTypeId} />
          <input type="hidden" name={`items[${index}].requestedQty`} value={line.requestedQty} />
          <Field label={t(locale, "common.product")}>
            <select
              className="field"
              required
              value={line.productId}
              onChange={(event) =>
                setLines((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, productId: event.target.value } : item,
                  ),
                )
              }
            >
              <option value="">{t(locale, "common.selectProduct")}</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {geoLabel(product, locale)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t(locale, "common.markingType")}>
            <select
              className="field"
              required
              value={line.markingTypeId}
              onChange={(event) =>
                setLines((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, markingTypeId: event.target.value }
                      : item,
                  ),
                )
              }
            >
              <option value="">{t(locale, "common.selectType")}</option>
              {markingTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {geoLabel(type, locale)}
                </option>
              ))}
            </select>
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
            <button
              type="button"
              className="btn btn-ghost sm:col-span-3 sm:w-fit"
              onClick={() =>
                setLines((current) => current.filter((_, itemIndex) => itemIndex !== index))
              }
            >
              {t(locale, "common.remove")}
            </button>
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="btn btn-ghost w-full sm:w-fit"
        onClick={() =>
          setLines((current) => [
            ...current,
            { productId: "", markingTypeId: "", requestedQty: "" },
          ])
        }
      >
        {t(locale, "common.addLine")}
      </button>
    </div>
  );
}
