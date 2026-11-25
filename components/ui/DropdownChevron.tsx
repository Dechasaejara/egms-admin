import { NavIcon } from "@/components/layout/NavIcon";

const TONE_CLASS = {
  header: "header-chrome-chevron",
  field: "dropdown-caret",
  accordion: "accordion-chevron",
  nav: "nav-item-chevron",
} as const;

/**
 * Shared menu/dropdown affordance — header chrome, forms, accordion, nav.
 */
export function DropdownChevron({
  open = false,
  tone = "header",
  className = "",
}: {
  open?: boolean;
  tone?: keyof typeof TONE_CLASS;
  className?: string;
}) {
  const icon = tone === "nav" ? "chevron" : "chevronDown";
  return (
    <NavIcon
      name={icon}
      className={[TONE_CLASS[tone], open ? "is-open" : "", className].filter(Boolean).join(" ")}
    />
  );
}