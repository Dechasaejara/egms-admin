"use client";

import {
  Select,
  type SelectProps,
  type SelectSize,
} from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

function chromeForSize(size: SelectSize) {
  if (size === "sm") return 56;
  if (size === "lg") return 68;
  return 62;
}

/**
 * Select that sizes its trigger (and therefore the portaled menu) to the
 * longest option label — reusable chrome for header, login, forms, etc.
 */
type FitSelectProps = SelectProps & {
  /** Optional cap so compact chrome (e.g. mobile header) cannot overflow. */
  maxFitPx?: number;
};

export function FitSelect({
  options,
  size = "md",
  className,
  classNames,
  placeholder,
  maxFitPx,
  ...props
}: FitSelectProps) {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [minWidthPx, setMinWidthPx] = useState<number>();

  const longestLabel = useMemo(() => {
    let best = placeholder ?? "";
    for (const option of options) {
      if (option.label.length > best.length) best = option.label;
    }
    return best;
  }, [options, placeholder]);

  useLayoutEffect(() => {
    const node = measureRef.current;
    if (!node) return;
    const fitted = Math.ceil(node.offsetWidth + chromeForSize(size));
    setMinWidthPx(maxFitPx ? Math.min(fitted, maxFitPx) : fitted);
  }, [longestLabel, size, maxFitPx]);

  return (
    <div
      className="ui-fit-select"
      style={
        minWidthPx
          ? ({
              ["--ui-fit-select-min-width"]: `${minWidthPx}px`,
            } as CSSProperties)
          : undefined
      }
    >
      <span
        ref={measureRef}
        className={cx("ui-fit-select-measure", `ui-fit-select-measure--${size}`)}
        aria-hidden
      >
        {longestLabel}
      </span>
      <Select
        {...props}
        options={options}
        size={size}
        placeholder={placeholder}
        className={cx("ui-fit-select-field", className)}
        classNames={{
          ...classNames,
          root: cx("ui-fit-select-root", classNames?.root),
          trigger: cx("ui-fit-select-trigger", classNames?.trigger),
          popover: cx("ui-fit-select-popover", classNames?.popover),
        }}
      />
    </div>
  );
}
