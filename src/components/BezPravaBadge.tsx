"use client";

import { useLocale } from "../i18n/LocaleProvider";

export default function BezPravaBadge({
  className = "",
  size = "sm",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  const { t } = useLocale();
  const compact = size === "sm";

  return (
    <span
      className={`pointer-events-none absolute z-[2] inline-flex items-center gap-1 rounded-full border border-white/30 bg-[linear-gradient(135deg,rgba(8,36,22,0.92),rgba(0,134,62,0.88))] text-white shadow-[0_6px_16px_rgba(8,36,22,0.35)] backdrop-blur-md ${
        compact
          ? "bottom-1.5 left-1.5 px-1.5 py-0.5 sm:bottom-2 sm:left-2 sm:px-2 sm:py-[3px]"
          : "bottom-3 left-3 px-2.5 py-1"
      } ${className}`}
    >
      <span
        className={`shrink-0 rounded-full bg-[#9af5c4] shadow-[0_0_8px_rgba(154,245,196,0.85)] ${
          compact ? "h-1.5 w-1.5" : "h-2 w-2"
        }`}
      />
      <span
        className={`font-extrabold leading-none tracking-[0.02em] ${
          compact ? "text-[9px] sm:text-[10px]" : "text-[11px]"
        }`}
      >
        {t("car.bezPrava")}
      </span>
    </span>
  );
}
