import "server-only";
import { cookies } from "next/headers";
import { unstable_noStore as noStore } from "next/cache";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/lib/i18n/config";

export async function getLocale(): Promise<Locale> {
  noStore();
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
