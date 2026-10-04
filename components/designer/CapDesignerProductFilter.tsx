"use client";

import { Suspense, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";

type ProductOption = {
  id: string;
  nameEn: string;
  nameAm?: string;
  brandNameEn?: string;
  brandNameAm?: string;
};

function CapDesignerProductFilterInner({
  locale,
  products,
  value = "",
  disabled = false,
}: {
  locale: Locale;
  products: ProductOption[];
  value?: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = useCallback(
    (productId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (productId) {
        params.set("productId", productId);
      } else {
        params.delete("productId");
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [pathname, router, searchParams],
  );

  return (
    <div className="w-full min-w-[min(100%,16rem)] sm:w-64">
      <DropdownField
        label={t(locale, "designer.product")}
        locale={locale}
        value={value}
        disabled={disabled || products.length === 0}
        onValueChange={onChange}
        placeholder={t(locale, "designer.productPlaceholder")}
        options={[
          { value: "", label: t(locale, "designer.productDefault") },
          ...products.map((product) => ({
            value: product.id,
            label: geoLabel(
              {
                nameEn: product.brandNameEn || product.nameEn,
                nameAm: product.brandNameAm || product.nameAm,
              },
              locale,
            ),
          })),
        ]}
      />
    </div>
  );
}

export function CapDesignerProductFilter(
  props: Parameters<typeof CapDesignerProductFilterInner>[0],
) {
  return (
    <Suspense fallback={null}>
      <CapDesignerProductFilterInner {...props} />
    </Suspense>
  );
}
