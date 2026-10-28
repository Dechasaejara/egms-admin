import { Children, type ReactNode } from "react";
import { DetailPanel, WorkflowStack } from "@/components/ui/DetailLayout";
import { t, type Locale } from "@/lib/i18n";

export const lifecycleFormClass = "lifecycle-form";

export function LifecycleNextStep({ children }: { children: ReactNode }) {
  return <div className="lifecycle-next-step">{children}</div>;
}

function visibleChildren(children: ReactNode) {
  return Children.toArray(children).filter((child) => {
    if (child === null || child === undefined) return false;
    if (typeof child === "boolean") return false;
    return true;
  });
}

export function LifecycleAside({
  locale,
  title,
  description,
  icon,
  children,
}: {
  locale: Locale;
  title: string;
  description?: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const items = visibleChildren(children);

  return (
    <DetailPanel title={title} description={description} icon={icon} tone="aside">
      {items.length > 0 ? (
        <WorkflowStack>{items}</WorkflowStack>
      ) : (
        <p className="detail-empty">{t(locale, "common.noLifecycleActions")}</p>
      )}
    </DetailPanel>
  );
}
