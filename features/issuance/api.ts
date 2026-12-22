import "server-only";
import { getDotcodeStatus, runDotcodeSelfTest } from "@/lib/api/dotcode";
import { dotcodeStatusSchema } from "@/features/issuance/schemas";
import type { DotcodeStatus } from "@/lib/api/types";

function keepStatus(status: DotcodeStatus): DotcodeStatus {
  const parsed = dotcodeStatusSchema.safeParse(status);
  if (!parsed.success) {
    console.error("Issuance status failed schema parse", parsed.error.flatten());
  }
  return status;
}

export async function getDotcodeStatusForFeature(
  token: string,
): Promise<DotcodeStatus> {
  const status = await getDotcodeStatus(token);
  return keepStatus(status);
}

export function runDotcodeSelfTestForFeature(token: string) {
  return runDotcodeSelfTest(token);
}

export { getDotcodeStatus, runDotcodeSelfTest };
