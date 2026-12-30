export const STAGING_API_URL = "http://localhost:3010/api/v1";
export const STAGING_MEDIA_URL = "http://127.0.0.1:9010/rentcar-staging";

export function isFrontendStaging() {
  return process.env.NEXT_PUBLIC_APP_ENV === "staging";
}

export function assertFrontendStagingConfig() {
  if (!isFrontendStaging()) return;
  const api = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  if (api !== STAGING_API_URL) {
    throw new Error(
      `[STAGING GUARD] NEXT_PUBLIC_API_URL must be ${STAGING_API_URL}. Got: ${api || "(empty)"}`,
    );
  }
  const media = (process.env.NEXT_PUBLIC_MEDIA_URL || "").replace(/\/$/, "");
  if (media && media !== STAGING_MEDIA_URL && media !== "http://localhost:9010/rentcar-staging") {
    throw new Error(
      `[STAGING GUARD] NEXT_PUBLIC_MEDIA_URL must be local MinIO rentcar-staging. Got: ${media}`,
    );
  }
  if (/onrender\.com|neon\.tech|vercel\.app|r2\.dev|cloudflare/i.test(api + media)) {
    throw new Error("[STAGING GUARD] Production/cloud URL in frontend staging env.");
  }
}
