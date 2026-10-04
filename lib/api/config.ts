const ENV_KEY = "EGMS_API_BASE_URL";

export function getApiBaseUrl(): string {
  const baseUrl = process.env[ENV_KEY]?.trim();
  if (!baseUrl) {
    throw new Error(
      `${ENV_KEY} is not set. Copy .env.example to .env.local and set the API base URL.`,
    );
  }
  return baseUrl.replace(/\/$/, "");
}
