"use client";

import { useLocale } from "@/src/i18n/LocaleProvider";

export default function CompanyPendingBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { t } = useLocale();
  return (
    <div
      className={`rounded-2xl border border-[#f0d4a8] bg-[#fff8e8] ${
        compact ? "px-3 py-3" : "px-4 py-4"
      }`}
    >
      <p className="text-[13px] font-bold text-[#9a6b12]">
        {t("gate.title")}
      </p>
      <p
        className={`mt-1 leading-5 text-[#8a6d2b] ${
          compact ? "text-[12px]" : "text-[13px]"
        }`}
      >
        {t("gate.body")}
      </p>
    </div>
  );
}
