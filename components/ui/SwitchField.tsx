"use client";

import { useId, useState } from "react";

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
  /** Controlled on/off. Prefer with `onCheckedChange`. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  value?: string;
}) {
  const id = useId();
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const isControlled = checked !== undefined;
  const isOn = isControlled ? checked : uncontrolled;

  return (
    <div className={`switch-field ${className}`.trim()}>
      <div className="switch-field-copy">
        <span id={`${id}-label`} className="switch-field-label">
          {label}
        </span>
        {description ? <span className="switch-field-description">{description}</span> : null}
      </div>
      <label className="switch" htmlFor={id}>
        <input
          id={id}
          className="switch-input"
          type="checkbox"
          role="switch"
          name={name}
          value={value}
          checked={isOn}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            const next = event.target.checked;
            if (!isControlled) setUncontrolled(next);
            onCheckedChange?.(next);
          }}
        />
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
      </label>
    </div>
  );
}
