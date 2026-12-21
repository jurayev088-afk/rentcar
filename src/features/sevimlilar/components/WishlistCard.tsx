"use client";

import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { CarCard } from "@/src/components/Cars";
import CarsLoadingGrid from "@/src/components/CarsLoadingGrid";
import { UseWishlist } from "@/src/constants/UseWishlist";
import Link from "next/link";
import { useLocale } from "@/src/i18n/LocaleProvider";

/** Mobile: 1 ustun — /cars bilan bir xil */
const carsGridClass =
  "grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4";

export default function WishlistCard() {
  const router = useRouter();
  const { t } = useLocale();
  const { wishlist, isLoading } = UseWishlist();

  return (
    <div className="min-h-screen bg-[var(--h-bg)] py-2 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-5 lg:px-8">
        <div className="mb-2 flex items-center gap-2 text-sm text-[var(--h-muted)]">
          <Link
            href="/"
            className="text-[var(--h-muted)] no-underline hover:text-[var(--h-green-text)]"
          >
            {t("nav.home")}
          </Link>
          <span>/</span>
          <span className="font-semibold text-[var(--h-ink)]">
            {t("nav.favorites")}
          </span>
        </div>

        {isLoading ? (
          <CarsLoadingGrid count={6} />
        ) : wishlist.length > 0 ? (
          <div className={carsGridClass}>
            {wishlist.map((car) => (
              <CarCard key={car.id} car={car} showWishlist />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d7e8dd] bg-white px-6 py-16 text-center sm:py-20">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf6ef] text-[#00863e]">
              <Heart size={28} className="fill-[#00863e]/30 text-[#00863e]" />
            </div>

            <h2 className="text-xl font-bold text-[#1f2d25]">
              {t("wish.empty")}
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm text-[#6d7a73]">
              {t("wish.hint")}
            </p>

            <button
              type="button"
              onClick={() => router.push("/cars")}
              className="mt-7 rounded-full bg-[#00863e] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#006f35]"
            >
              {t("wish.seeCars")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
