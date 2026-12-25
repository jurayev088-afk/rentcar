"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Car,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import Cars from "@/src/components/Cars";
import CarsLoadingGrid from "@/src/components/CarsLoadingGrid";
import { useCompany } from "@/src/hooks/use-companies";
import {
  COMPANY_PAGE_SIZE,
  useInfiniteCars,
} from "@/src/hooks/use-cars";
import { toMoneyNumber } from "@/src/lib/format";
import CompanyLogoMark from "@/src/components/CompanyLogoMark";
import { companyLogo } from "@/src/lib/media";
import { mapApiCarToUi } from "@/src/lib/map-car";
import { normalizePoint, pickUsableAddress } from "@/src/lib/yandex-navigation";
import CarLocationCard from "@/src/features/mashinalar/components/CarLocationCard";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { startPhoneCall, telHref } from "@/src/lib/input-masks";

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index + 1 <= Math.round(value);
        return (
          <Star
            key={index}
            className={`h-4 w-4 ${
              filled
                ? "fill-[#f5b301] text-[#f5b301] drop-shadow-[0_1px_2px_rgba(245,179,1,0.35)]"
                : "text-[#e2e6e3]"
            }`}
          />
        );
      })}
    </div>
  );
}

function CompanyDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[1240px] px-3 py-5 sm:px-5 sm:py-7 lg:px-8">
        <div className="mb-5 flex items-center gap-2">
          <div className="h-9 w-44 animate-pulse rounded-full bg-[#dde5e1]" />
          <p className="text-sm font-semibold text-[#00863e]">Yuklanmoqda...</p>
        </div>

        <div className="mb-7 overflow-hidden rounded-[28px] border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_20px_50px_rgba(16,37,26,0.1)]">
          <div className="h-[140px] animate-pulse bg-[#dde5e1] sm:h-[168px]" />
          <div className="relative px-4 pb-5 sm:px-6 sm:pb-6">
            <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
              <div className="h-[96px] w-[96px] animate-pulse rounded-[22px] bg-[#dde5e1] sm:h-[112px] sm:w-[112px]" />
              <div className="flex-1 space-y-2 pb-1">
                <div className="h-3 w-24 animate-pulse rounded bg-[#dde5e1]" />
                <div className="h-8 w-56 animate-pulse rounded-xl bg-[#dde5e1] sm:w-72" />
                <div className="h-4 w-40 animate-pulse rounded bg-[#dde5e1]" />
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4 h-7 w-56 animate-pulse rounded-xl bg-[#dde5e1]" />
        <CarsLoadingGrid count={8} />
        <div className="mt-8 flex justify-center">
          <span className="inline-flex h-10 w-10 animate-spin rounded-full border-[3px] border-[#c5d9cc] border-t-[#00863e]" />
        </div>
      </div>
    </div>
  );
}

export default function CompanyDetailPage() {
  const { t } = useLocale();
  const params = useParams();
  const id = String(params.id || "");
  const { data: company, isLoading, isError } = useCompany(id);

  const {
    data: carsPages,
    isPending: carsPending,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteCars({
    companyId: id || undefined,
    pageSize: COMPANY_PAGE_SIZE,
    sort: "newest",
  });

  const cars = useMemo(
    () =>
      (carsPages?.pages ?? []).flatMap((p) => p.items).map(mapApiCarToUi),
    [carsPages?.pages],
  );

  /** Kompaniya joylashuvi: avval company.lat/lng, bo‘lmasa birinchi mashina koordinatasi */
  const routeTarget = useMemo(() => {
    const rawCars = (carsPages?.pages ?? []).flatMap((page) => page.items);
    let coords = normalizePoint({ lat: company?.lat, lng: company?.lng });
    if (!coords) {
      for (const item of rawCars) {
        const point = normalizePoint({ lat: item.lat, lng: item.lng });
        if (point) {
          coords = point;
          break;
        }
      }
    }
    const address = pickUsableAddress(
      company?.address,
      ...rawCars.map((item) => item.address),
    );
    return {
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      address,
    };
  }, [carsPages?.pages, company]);

  const totalCars =
    carsPages?.pages?.[0]?.meta?.total ??
    company?._count?.cars ??
    cars.length;

  const carsInitialLoading =
    (carsPending || (isFetching && !isFetchingNextPage)) && cars.length === 0;

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);

  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    void fetchNextPage().finally(() => {
      loadingMoreRef.current = false;
    });
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { root: null, rootMargin: "280px 0px", threshold: 0 },
    );

    io.observe(node);
    return () => io.disconnect();
  }, [loadMore, cars.length]);

  if (isLoading) {
    return <CompanyDetailSkeleton />;
  }

  if (isError || !company) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#eef2f0]">
          <Building2 className="h-7 w-7 text-[#b0bbb5]" />
        </div>
        <h1 className="text-2xl font-bold text-[#1f2d25]">
          {t("company.notFound")}
        </h1>
        <Link
          href="/kompaniyalar"
          className="mt-4 inline-flex items-center gap-2 font-bold text-[#00863e] no-underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("book.back")}
        </Link>
      </div>
    );
  }

  const rating = toMoneyNumber(company.ratingAvg, 0);

  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[1240px] px-3 py-3 sm:px-5 sm:py-6 lg:px-8">
        <Link
          href="/kompaniyalar"
          className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#e5e9e7] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#5a675f] no-underline shadow-sm transition hover:border-[#b9dfc6] hover:text-[#00863e] sm:mb-4 sm:px-3.5 sm:py-2 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          {t("company.all")}
        </Link>

        <section className="mb-3 overflow-hidden rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_8px_22px_rgba(16,37,26,0.07)] sm:mb-6 sm:rounded-[24px]">
          <div className="relative h-[64px] overflow-hidden bg-[#0f1f16] sm:h-[120px]">
            {companyLogo(company.logoUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={companyLogo(company.logoUrl)}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-40 blur-[1.5px]"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1f16] via-[#0f1f16]/55 to-[#00863e]/30" />
            <span className="absolute left-2.5 top-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-md ring-1 ring-white/25 sm:left-4 sm:top-3 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-[11px]">
              <BadgeCheck className="h-3 w-3 text-[#7ddea3] sm:h-3.5 sm:w-3.5" />
              {t("company.verified")}
            </span>
          </div>

          <div className="relative px-3 pb-3 pt-0 sm:px-5 sm:pb-4">
            <div className="-mt-7 flex items-end gap-2.5 sm:-mt-10 sm:gap-4">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--h-line)] bg-white p-0.5 shadow-[0_6px_16px_rgba(16,37,26,0.16)] sm:h-[84px] sm:w-[84px] sm:rounded-2xl">
                <div className="relative h-full w-full overflow-hidden rounded-lg bg-[#eef2f0] sm:rounded-xl">
                  <CompanyLogoMark
                    logoUrl={company.logoUrl}
                    name={company.name}
                    sizes="84px"
                  />
                </div>
              </div>
              <div className="min-w-0 flex-1 pb-0.5">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Stars value={rating} />
                  <span className="text-[12px] font-extrabold text-[#1f2d25] sm:text-sm">
                    {rating.toFixed(1)}
                  </span>
                  <span className="text-[10px] text-[#8a9690] sm:text-xs">
                    ({company.ratingCount})
                  </span>
                </div>
              </div>
            </div>

            <h1 className="mt-2 text-[16px] font-extrabold leading-5 tracking-tight text-[#1f2d25] sm:mt-2.5 sm:text-2xl sm:leading-7">
              {company.name}
            </h1>

            {company.description && (
              <p className="mt-2 line-clamp-2 max-w-2xl text-[12px] leading-4 text-[#6d7a73] sm:mt-2.5 sm:text-sm sm:leading-relaxed">
                {company.description}
              </p>
            )}

            <div className="mt-2 flex items-center gap-1.5 sm:mt-3 sm:gap-2">
              <div className="inline-flex items-center gap-1 rounded-full bg-[#eaf6ef] px-2.5 py-1.5 text-[11px] font-extrabold text-[#1f2d25] ring-1 ring-[#b9dfc6] sm:px-3 sm:py-2 sm:text-sm">
                <Car className="h-3.5 w-3.5 text-[#00863e]" />
                {t("company.carsCount", { n: totalCars })}
              </div>
              {telHref(company.phone) && (
                <a
                  href={telHref(company.phone)}
                  onClick={(e) => startPhoneCall(e, company.phone)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#00863e] px-3 py-1.5 text-[12px] font-extrabold text-white no-underline sm:flex-none sm:px-4 sm:py-2 sm:text-sm"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {t("company.call")}
                </a>
              )}
            </div>
          </div>
        </section>

        {(routeTarget.lat !== null || routeTarget.address) && (
          <div className="mb-3 sm:mb-5">
            <CarLocationCard
              lat={routeTarget.lat ?? Number.NaN}
              lng={routeTarget.lng ?? Number.NaN}
              title={company.name}
              address={routeTarget.address || t("details.noAddress")}
              hasCoords={
                routeTarget.lat !== null && routeTarget.lng !== null
              }
              companyAddress={company.address}
            />
          </div>
        )}

        <div className="mb-2 flex items-center justify-between gap-2 sm:mb-4">
          <h2 className="text-[15px] font-extrabold text-[#1f2d25] sm:text-xl">
            {t("company.carsTitle")}
          </h2>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#00863e] ring-1 ring-[#d7e8dd] sm:px-3.5 sm:py-1.5 sm:text-xs">
            {totalCars} ta
          </span>
        </div>

        {carsInitialLoading ? (
          <CarsLoadingGrid count={8} />
        ) : (
          <>
            <Cars
              cars={cars}
              filteredCars={cars}
              showWishlist={false}
              showUnavailable
              isLoading={false}
              forceEmpty={!carsPending && !isFetching && cars.length === 0}
            />

            <div ref={sentinelRef} className="h-8 w-full" aria-hidden />

            {isFetchingNextPage && (
              <div className="mt-2 flex justify-center py-4">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#00863e]">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#d7e8dd] border-t-[#00863e]" />
                  Yana yuklanmoqda...
                </span>
              </div>
            )}

            {!hasNextPage && cars.length > 0 && (
              <p className="mt-2 pb-4 text-center text-xs text-[#8a9690]">
                Barcha mashinalar ko‘rsatildi
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
