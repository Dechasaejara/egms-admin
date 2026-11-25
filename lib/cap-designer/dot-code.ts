export function dotCodeFromUid(uid: string) {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!clean) return "0000-0000-0000";
  const core = (clean.length > 16 ? clean.slice(-16) : clean).padStart(12, "0");
  const parts = core.match(/.{1,4}/g);
  return parts?.join("-") ?? core.slice(0, 16);
}

export function defaultStampUid(
  productId?: string,
  orgId?: string,
  variantId?: string,
) {
  const seed = variantId ?? productId ?? orgId ?? "egms-stamp";
  return `EGMS-${seed.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
}
