"use client";

import { useState } from "react";
import { SwitchField as AgencySwitchField } from "@dechasaejara/react";

export function SwitchField({
  name,
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  className = "",
  value = "on",
}: {
  name?: string;
  label: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  value?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const isControlled = checked !== undefined;
  const isOn = isControlled ? checked : uncontrolled;

  return (
    <>
      {name && isOn ? (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      ) : null}
      <AgencySwitchField
        label={label}
        description={description}
        checked={isOn}
        disabled={disabled}
        className={className}
        onCheckedChange={(next) => {
          if (!isControlled) setUncontrolled(next);
          onCheckedChange?.(next);
        }}
      />
    </>
  );
}
