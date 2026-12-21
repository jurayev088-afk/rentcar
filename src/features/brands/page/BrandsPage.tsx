"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { brandLabel } from "@/src/lib/media";
import BrandMark from "@/src/components/BrandMark";
import type { StaticBrand } from "@/src/lib/static-catalog";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function BrandsPage({ brands: allBrands }: { brands: StaticBrand[] }) {
  const [q, setQ] = useState("");
  const { t } = useLocale();

  const brands = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return allBrands;
    return allBrands.filter((b) => {
      const name = b.name.toLowerCase();
      const country = (b.country || "").toLowerCase();
      return name.includes(query) || country.includes(query);
    });
  }, [allBrands, q]);

  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[1100px] px-3 py-5 sm:px-5 sm:py-7 lg:px-6">
        <header className="mb-5 rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[var(--h-ink)] sm:text-2xl">
                {t("brands.title")}
              </h1>
              <p className="mt-0.5 text-sm text-[var(--h-muted)]">
                {t("brands.lead")}
                {allBrands.length > 0 ? (
                  <span className="text-[#8a9690]">
                    {t("brands.count", { n: allBrands.length })}
                  </span>
                ) : null}
              </p>
            </div>
            <div className="relative w-full sm:max-w-[280px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a9690]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("common.search")}
                className="h-11 w-full rounded-xl border border-[var(--h-line)] bg-[var(--h-bg)] pl-9 pr-3 text-sm font-medium text-[var(--h-ink)] outline-none transition placeholder:text-[var(--h-muted)] focus:border-[#00863e] focus:bg-[var(--h-card)] focus:ring-2 focus:ring-[#00863e]/12"
              />
            </div>
          </div>
        </header>

        {brands.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[var(--h-line)] bg-[var(--h-card)] px-4 py-10 text-center text-sm text-[var(--h-muted)]">
            {t("brands.empty", { q })}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
          {brands.map((item) => {
            const label = brandLabel(item.name);
            return (
              <Link
                key={item.id || item.slug || item.name.toLowerCase()}
                href={`/cars?brand=${encodeURIComponent(item.name)}`}
                className="group flex cursor-pointer flex-col items-center rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-3 no-underline shadow-[0_4px_14px_rgba(16,37,26,0.04)] transition hover:-translate-y-0.5 hover:border-[#b9dfc6] hover:shadow-[0_10px_24px_rgba(0,134,62,0.1)] active:scale-[0.98]"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--h-green-soft)] ring-1 ring-[var(--h-line)] transition group-hover:ring-[#c6e5d1] sm:h-16 sm:w-16">
                  <BrandMark
                    brand={item.name}
                    logoUrl={item.logo}
                    size={48}
                  />
                </div>

                <h2 className="mt-2.5 w-full truncate text-center text-[12px] font-bold leading-tight text-[var(--h-ink)] transition group-hover:text-[var(--h-green-text)] sm:text-[13px]">
                  {label}
                </h2>

                {item.country ? (
                  <p className="mt-0.5 w-full truncate text-center text-[10px] text-[#8a9690]">
                    {item.country}
                  </p>
                ) : null}

                <span className="mt-2 inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#00863e] opacity-0 transition group-hover:opacity-100">
                  {t("home.view")}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
