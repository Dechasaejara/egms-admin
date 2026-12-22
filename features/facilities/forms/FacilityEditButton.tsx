"use client";

import { useState } from "react";
import { EditFacilityForm } from "@/features/facilities/forms/EditFacilityForm";
import { NavIcon } from "@/components/layout/NavIcon";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/CreateModal";
import type { Facility, Organization } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function FacilityEditButton({
  locale,
  facility,
  organizations,
}: {
  locale: Locale;
  facility: Facility;
  organizations: QueryResult<Organization[]>;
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
        {t(locale, "facilities.editAction")}
      </Button>
      <FormModal
        locale={locale}
        open={open}
        onClose={() => setOpen(false)}
        title={t(locale, "facilities.editTitle")}
        description={t(locale, "facilities.editBody")}
      >
        <EditFacilityForm
          locale={locale}
          facility={facility}
          organizations={organizations}
          modal
        />
      </FormModal>
    </>
  );
}
