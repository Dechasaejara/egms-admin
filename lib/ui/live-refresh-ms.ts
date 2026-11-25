/** Default live dashboard refresh — avoid 429 from RSC storms (was 5s). */
export const LIVE_REFRESH_MS = 15_000;

/** Device monitor — same cadence as other live consoles (avoid 5s RSC + API storms). */
export const DEVICE_MONITOR_LIVE_REFRESH_MS = LIVE_REFRESH_MS;
