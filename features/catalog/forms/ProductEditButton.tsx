"use client";

import { useState } from "react";
import { EditProductForm } from "@/features/catalog/forms/EditProductForm";
import { NavIcon } from "@/components/layout/NavIcon";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/CreateModal";
import type { Product } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function ProductEditButton({
  locale,
  product,
}: {
  locale: Locale;
  product: Product;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        appearance="outline"
        size="sm"
        icon={<NavIcon name="edit" />}
        onClick={() => setOpen(true)}
      >
        {t(locale, "catalog.editAction")}
      </Button>
      <FormModal
        locale={locale}
        open={open}
        onClose={() => setOpen(false)}
        title={t(locale, "catalog.editTitle")}
        description={t(locale, "catalog.editBody")}
      >
        <EditProductForm locale={locale} product={product} modal />
      </FormModal>
    </>
  );
}
