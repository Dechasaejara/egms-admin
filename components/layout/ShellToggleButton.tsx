"use client";

import { NavIcon } from "@/components/layout/NavIcon";

export function ShellToggleButton({
  kind,
  label,
  expanded,
  onClick,
  className = "",
}: {
  kind: "menu" | "collapse" | "expand" | "close";
  label: string;
  expanded?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`shell-toggle-btn ${className}`.trim()}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
    >
      {kind === "menu" ? (
        <span className="shell-toggle-menu-lines" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      ) : kind === "close" ? (
        <NavIcon name="close" className="shell-toggle-icon" />
      ) : (
        <NavIcon
          name={kind === "expand" ? "expand" : "collapse"}
          className="shell-toggle-icon"
        />
      )}
    </button>
  );
}
