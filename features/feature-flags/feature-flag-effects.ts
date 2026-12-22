const FLAG_EFFECT_KEYS = {
  "stamp.payment.required": "admin.flagEffectStampPayment",
  "verification.risk.enabled": "admin.flagEffectVerificationRisk",
  "public.verification": "admin.flagEffectPublicVerification",
  "licensing.renewal.online": "admin.flagEffectLicensingRenewal",
  "erp.integration": "admin.flagEffectErp",
  "edge.gateway": "admin.flagEffectEdge",
  "ussd.verification": "admin.flagEffectUssd",
} as const;

export type FeatureFlagEffectKey =
  (typeof FLAG_EFFECT_KEYS)[keyof typeof FLAG_EFFECT_KEYS];

export function featureFlagEffectKey(key: string): FeatureFlagEffectKey | null {
  return FLAG_EFFECT_KEYS[key as keyof typeof FLAG_EFFECT_KEYS] ?? null;
}
