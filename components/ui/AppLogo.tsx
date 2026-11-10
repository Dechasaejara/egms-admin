import Image from "next/image";
import type { CSSProperties } from "react";

export const APP_LOGO_SRC = "/logo.webp";

const LOGO_INTRINSIC = { width: 1254, height: 1254 } as const;

const SIZES: Record<
  "sm" | "md" | "lg" | "hero",
  { width: number; height: number; className: string; style?: CSSProperties }
> = {
  sm: {
    ...LOGO_INTRINSIC,
    className: "max-h-8 max-w-8",
    style: { width: "auto", height: "auto" },
  },
  md: {
    ...LOGO_INTRINSIC,
    className: "max-h-10 max-w-10",
    style: { width: "auto", height: "auto" },
  },
  lg: {
    ...LOGO_INTRINSIC,
    className: "max-h-[4.5rem] max-w-[4.5rem]",
    style: { width: "auto", height: "auto" },
  },
  hero: {
    ...LOGO_INTRINSIC,
    className: "w-full max-w-[20rem]",
    style: { width: "100%", height: "auto" },
  },
};

export function AppLogo({
  alt,
  size = "md",
  priority = false,
  className = "",
}: {
  alt: string;
  size?: keyof typeof SIZES;
  priority?: boolean;
  className?: string;
}) {
  const config = SIZES[size];
  return (
    <Image
      src={APP_LOGO_SRC}
      alt={alt}
      width={config.width}
      height={config.height}
      priority={priority}
      style={config.style}
      className={`app-logo object-contain ${config.className} ${className}`.trim()}
    />
  );
}
