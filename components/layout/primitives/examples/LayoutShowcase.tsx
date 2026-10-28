"use client";

import { Button } from "@/components/ui/Button";
import {
  FieldGroup,
  FormGrid,
  FormGridItem,
  GridCol,
  LayoutGrid,
  PageFrame,
  PrimaryActions,
  SectionPanel,
  Stack,
} from "@/components/layout/primitives";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

/**
 * Reference composition — copy patterns from here into real pages.
 * Strings are i18n-backed; do not hardcode copy in production screens.
 */
export function LayoutShowcase({ locale }: { locale: Locale }) {
  return (
    <PageFrame
      title={t(locale, "layoutShowcase.title")}
      description={t(locale, "layoutShowcase.description")}
      actions={
        <PrimaryActions>
          <Button type="button" variant="secondary">
            {t(locale, "common.cancel")}
          </Button>
          <Button type="button" variant="primary">
            {t(locale, "common.save")}
          </Button>
        </PrimaryActions>
      }
    >
      <LayoutGrid>
        <GridCol span={8}>
          <SectionPanel
            title={t(locale, "layoutShowcase.sectionTitle")}
            description={t(locale, "layoutShowcase.sectionDesc")}
          >
            <FormGrid>
              <FormGridItem span={6}>
                <FieldGroup label={t(locale, "common.name")} htmlFor="demo-name" required>
                  <input id="demo-name" className="field" name="name" autoComplete="off" />
                </FieldGroup>
              </FormGridItem>
              <FormGridItem span={6}>
                <FieldGroup
                  label={t(locale, "common.code")}
                  htmlFor="demo-code"
                  hint={t(locale, "layoutShowcase.codeHint")}
                >
                  <input id="demo-code" className="field" name="code" autoComplete="off" />
                </FieldGroup>
              </FormGridItem>
            </FormGrid>
          </SectionPanel>
        </GridCol>
        <GridCol span={4}>
          <SectionPanel title={t(locale, "layoutShowcase.asideTitle")}>
            <Stack gap="sm">
              <p className="text-sm text-foreground-muted">{t(locale, "layoutShowcase.asideBody")}</p>
              <Button type="button" variant="primary" className="w-full">
                {t(locale, "layoutShowcase.asideCta")}
              </Button>
            </Stack>
          </SectionPanel>
        </GridCol>
      </LayoutGrid>
    </PageFrame>
  );
}
