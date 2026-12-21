"use client";

import { useLocale } from "@/src/i18n/LocaleProvider";

export default function Sozlamalar() {
  const { t } = useLocale();
  return (
    <div className="rounded-2xl border border-[#e5e9e7] bg-white p-6 text-sm text-[#6d7a73]">
      {t("page.settings")}
    </div>
  );
}
