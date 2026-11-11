import { cache } from "react";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import {
  PlatformBanner,
  PlatformModeStatePatch,
} from "@/components/platform/PlatformMode";
import { loadAppShellData } from "@/lib/app-shell-data";
import type { Locale } from "@/lib/i18n";

const getShellReference = cache(loadAppShellData);

/** Streamed shell chrome — does not block route `loading.tsx` / page RSC. */
export async function ShellPlatformBanner({ locale }: { locale: Locale }) {
  const { platform } = await getShellReference();
  return <PlatformBanner locale={locale} status={platform} />;
}

export async function ShellLocaleSwitcher({ locale }: { locale: Locale }) {
  const { languages } = await getShellReference();
  return <LocaleSwitcher locale={locale} languages={languages} />;
}

export async function ShellPlatformModeNotifier() {
  const { platform } = await getShellReference();
  return (
    <PlatformModeStatePatch restrictsWrites={Boolean(platform?.restrictsWrites)} />
  );
}
