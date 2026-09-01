import Image from "next/image";

export const APP_LOGO_SRC = "/HR-Main.webp";

const SIZES = {
  sm: { width: 32, height: 32, className: "h-8 w-8" },
  md: { width: 40, height: 40, className: "h-10 w-10" },
  lg: { width: 72, height: 72, className: "h-[4.5rem] w-[4.5rem]" },
  hero: { width: 320, height: 120, className: "h-auto w-full max-w-[20rem]" },
} as const;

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
      className={`app-logo object-contain ${config.className} ${className}`.trim()}
    />
  );
}
