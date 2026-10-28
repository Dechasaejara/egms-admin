import type { ReactNode } from "react";
import { cn } from "@/components/layout/primitives/cn";
import { Inline } from "@/components/layout/primitives/Inline";
import { PageCanvas } from "@/components/layout/primitives/PageCanvas";
import { Stack } from "@/components/layout/primitives/Stack";
import { LeadText, PageTitle } from "@/components/layout/primitives/Typography";

/**
 * Standard page shell: header block + content with consistent whitespace.
 * Pair with `PageHeader` on routes that need breadcrumbs/actions, or use this alone for simple pages.
 */
export function PageFrame({
  title,
  description,
  meta,
  actions,
  children,
  compact,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <PageCanvas compact={compact} className={className}>
      <header className="border-b border-border pb-6">
        <Inline justify="between" align="start" className="w-full gap-6">
          <Stack gap="sm" className="min-w-0 flex-1">
            <PageTitle>{title}</PageTitle>
            {description ? <LeadText>{description}</LeadText> : null}
            {meta ? <p className="text-sm text-foreground-muted">{meta}</p> : null}
          </Stack>
          {actions ? <div className="w-full shrink-0 sm:w-auto">{actions}</div> : null}
        </Inline>
      </header>
      <main className="min-w-0">{children}</main>
    </PageCanvas>
  );
}
