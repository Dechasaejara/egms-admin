import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import {
  PlatformBanner,
  PlatformModeStatePatch,
} from "@/components/platform/PlatformMode";
import { loadAppShellData } from "@/lib/app-shell-data";
import type { Locale } from "@/lib/i18n";

/** @deprecated Prefer `loadAppShellData` once in AppLayoutSession. */
export async function ShellPlatformBanner({ locale }: { locale: Locale }) {
  const { platform } = await loadAppShellData();
  return <PlatformBanner locale={locale} status={platform} />;
}

/** @deprecated Prefer `loadAppShellData` once in AppLayoutSession. */
export async function ShellLocaleSwitcher({ locale }: { locale: Locale }) {
  const { languages } = await loadAppShellData();
  return <LocaleSwitcher locale={locale} languages={languages} />;
}

/** @deprecated Prefer `loadAppShellData` once in AppLayoutSession. */
export async function ShellPlatformModeNotifier() {
  const { platform } = await loadAppShellData();
  return (
    <PlatformModeStatePatch restrictsWrites={Boolean(platform?.restrictsWrites)} />
  );
}
