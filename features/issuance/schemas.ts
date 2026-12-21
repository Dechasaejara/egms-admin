import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/api/dotcode.ts`,
 * `lib/api/types.ts` (`DotcodeStatus`), and `lib/dotcode-issuance.ts`.
 */
export const DOTCODE_ISSUANCE_MODES = [
  "off",
  "disabled",
  "none",
  "lab",
  "hsm",
] as const;

export const DOTCODE_ISSUANCE_DISABLED_MODES = ["off", "disabled", "none"] as const;

export const dotcodeIssuanceModeSchema = z.enum(DOTCODE_ISSUANCE_MODES);

const optionalText = z.string().optional();

export const dotcodeStatusSchema = z
  .object({
    mode: optionalText,
    issuance: optionalText,
    nodeEnv: optionalText,
    labAllowed: z.boolean().optional(),
    hsmReady: z.boolean().optional(),
    keysFromEnv: z.boolean().optional(),
    syncGenerateCap: z.number().optional(),
    offlineQrVerify: z.boolean().optional(),
  })
  .passthrough();

export type DotcodeIssuanceModeValue = z.infer<typeof dotcodeIssuanceModeSchema>;
export type DotcodeStatusRecord = z.infer<typeof dotcodeStatusSchema>;

export function parseDotcodeStatus(input: unknown) {
  return dotcodeStatusSchema.parse(input);
}

export function safeParseDotcodeStatus(input: unknown) {
  return dotcodeStatusSchema.safeParse(input);
}

export function parseDotcodeIssuanceMode(input: unknown) {
  return dotcodeIssuanceModeSchema.parse(input);
}

export function safeParseDotcodeIssuanceMode(input: unknown) {
  return dotcodeIssuanceModeSchema.safeParse(input);
}
