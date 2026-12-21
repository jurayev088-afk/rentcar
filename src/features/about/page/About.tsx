"use client";

import { useLocale } from "@/src/i18n/LocaleProvider";

export default function About() {
  const { t } = useLocale();
  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 py-8 sm:px-6 sm:py-12">
        <p className="m-0 text-[12px] font-bold uppercase tracking-[1.4px] text-[var(--h-green-text)]">
          RENTO
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--h-ink)]">
          {t("nav.about")}
        </h1>
        <div className="mt-5 space-y-4 rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] p-5 text-sm leading-6 text-[var(--h-muted)] shadow-[0_8px_24px_rgba(16,37,26,0.06)] sm:p-7">
          <p className="m-0">{t("about.p1")}</p>
          <p className="m-0">{t("about.p2")}</p>
        </div>
      </div>
    </div>
  );
}
