import type { ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";
import { Inline } from "@/components/layout/primitives/Inline";
import { Stack } from "@/components/layout/primitives/Stack";
import { CaptionText, EyebrowText, SectionTitle } from "@/components/layout/primitives/Typography";
import { themeSurface } from "@/components/theme";

export function SectionPanel({
  title,
  description,
  eyebrow,
  actions,
  children,
  className,
  pad = true,
}: {
  title?: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  const hasHead = title || description || eyebrow || actions;

  return (
    <section className={cn(pad ? themeSurface.cardPad : themeSurface.card, className)}>
      {hasHead ? (
        <Stack gap="sm" className="mb-6">
          <Inline justify="between" align="start" className="w-full gap-4">
            <Stack gap="tight" className="min-w-0 flex-1">
              {eyebrow ? <EyebrowText>{eyebrow}</EyebrowText> : null}
              {title ? <SectionTitle>{title}</SectionTitle> : null}
              {description ? <CaptionText className="max-w-prose">{description}</CaptionText> : null}
            </Stack>
            {actions ? <div className="shrink-0">{actions}</div> : null}
          </Inline>
        </Stack>
      ) : null}
      <div className="min-w-0">{children}</div>
    </section>
  );
}
