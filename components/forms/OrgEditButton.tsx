"use client";

import { useState } from "react";
import { EditOrganizationForm } from "@/features/organizations/forms/EditOrganizationForm";
import { NavIcon } from "@/components/layout/NavIcon";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/CreateModal";
import type { Organization } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function OrgEditButton({
  locale,
  organization,
}: {
  locale: Locale;
  organization: Organization;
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
        {t(locale, "orgs.editAction")}
      </Button>
      <FormModal
        locale={locale}
        open={open}
        onClose={() => setOpen(false)}
        title={t(locale, "orgs.editTitle")}
        description={t(locale, "orgs.editBody")}
      >
        <EditOrganizationForm locale={locale} organization={organization} modal />
      </FormModal>
    </>
  );
}
