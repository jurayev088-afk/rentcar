import { isFrontendStaging, STAGING_API_URL } from "@/src/lib/staging";

export default function StagingBanner() {
  if (!isFrontendStaging()) return null;
  const api = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  if (api !== STAGING_API_URL) return null;
  return (
    <div
      role="status"
      className="relative z-[9999] bg-[#c47a10] px-3 py-1.5 text-center text-[12px] font-bold tracking-wide text-white"
    >
      LOCAL STAGING — synthetic data · not production
    </div>
  );
}
