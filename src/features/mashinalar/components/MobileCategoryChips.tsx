"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCategories } from "@/src/hooks/use-categories";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { categoryLabel } from "@/src/i18n/category-label";

/** Mobile kategoriya chip’lari — /cars */
export default function MobileCategoryChips() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: categoriesData = [] } = useCategories();
  const activeId = searchParams.get("categoryId") || "";

  const chips = useMemo(() => {
    const rows = Array.isArray(categoriesData) ? categoriesData : [];
    return rows.map((c) => ({
      id: c.id,
      label: categoryLabel(c, locale, t),
    }));
  }, [categoriesData, locale, t]);

  const setCategory = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!id) params.delete("categoryId");
    else params.set("categoryId", id);
    const q = params.toString();
    router.replace(q ? `/cars?${q}` : "/cars");
  };

  if (chips.length === 0) return null;

  return (
    <div className="mb-3 -mx-0.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2 px-0.5 pb-0.5">
        <button
          type="button"
          onClick={() => setCategory("")}
          className={`shrink-0 rounded-full px-3.5 py-2 text-[12px] font-bold transition ${
            !activeId
              ? "bg-[#00863e] text-white shadow-[0_4px_12px_rgba(0,134,62,0.25)]"
              : "border border-[var(--h-line)] bg-[var(--h-card)] text-[var(--h-ink)]"
          }`}
        >
          {t("home.all")}
        </button>
        {chips.map((chip) => {
          const active = activeId === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setCategory(chip.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-[12px] font-bold transition ${
                active
                  ? "bg-[#00863e] text-white shadow-[0_4px_12px_rgba(0,134,62,0.25)]"
                  : "border border-[var(--h-line)] bg-[var(--h-card)] text-[var(--h-ink)]"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
