"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { CarCard } from "@/src/components/Cars";
import { mapApiCarToUi } from "@/src/lib/map-car";
import type { HomeData } from "@/src/types/api";
import { useLocale } from "@/src/i18n/LocaleProvider";

const shell =
  "mx-auto w-[min(calc(100%-80px),944px)] max-[860px]:w-[min(calc(100%-40px),760px)] max-[365px]:w-[calc(100%-28px)] lg:w-[min(calc(100%-8vw),1440px)]";

const eyebrow =
  "m-0 text-[25px] font-bold leading-[1.15] tracking-[-0.03em] text-[var(--h-ink)] ";

export default function PopularCars({
  data,
}: {
  data: HomeData;
}) {
  const { t } = useLocale();
  const cars = useMemo(
    () =>
      (data.topCars ?? [])
        .slice(0, 20)
        .filter(
          (item) =>
            !item.isRented && !item.isBooked && !item.isUnderReview,
        )
        .map(mapApiCarToUi)
        .filter((item) => item.status === "MAVJUD"),
    [data.topCars],
  );

  

  return (
    <section
      id="popular"
      className={`${shell} scroll-mt-24 overflow-x-hidden py-[clamp(5px,3vw,44px)]`}
    >
      <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
        <p className={eyebrow}>{t("home.topCars")}</p>
        <Link
          className="inline-flex cursor-pointer shrink-0 items-center gap-1.5 text-sm font-bold text-[var(--h-green-text)] no-underline hover:underline"
          href="/top-mashinalar"
        >
          {t("home.all")}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {cars.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--h-line)] bg-[var(--h-card)] px-4 py-6 text-sm text-[var(--h-muted)]">
          {t("home.emptyCars")}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-5">
          {cars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </section>
  );
}
