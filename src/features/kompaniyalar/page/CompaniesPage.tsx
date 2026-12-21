"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Car,
  MapPin,
  Star,
} from "lucide-react";
import { useCompanies } from "@/src/hooks/use-companies";
import CompanyLogoMark from "@/src/components/CompanyLogoMark";
import { toMoneyNumber } from "@/src/lib/format";
import { pickUsableAddress } from "@/src/lib/yandex-navigation";
import { useLocale } from "@/src/i18n/LocaleProvider";

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index + 1 <= Math.round(value);
        return (
          <Star
            key={index}
            className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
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

function rankStyle(rank: number) {
  if (rank === 1)
    return "bg-gradient-to-br from-[#f5d76e] via-[#f0b429] to-[#d4920a] text-[#3d2a00]";
  if (rank === 2)
    return "bg-gradient-to-br from-[#e8edf2] via-[#c5ced8] to-[#9aa8b5] text-[#1f2d25]";
  if (rank === 3)
    return "bg-gradient-to-br from-[#f0c9a8] via-[#d9956c] to-[#b8734a] text-[#3d2214]";
  return "bg-[#eaf6ef] text-[#00863e] ring-1 ring-[#b9dfc6]";
}

export default function CompaniesPage() {
  const { t } = useLocale();
  const { data, isLoading, isError } = useCompanies({ page: 1, limit: 50 });
  const companies = data?.items ?? [];

  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[1240px] px-3 py-6 sm:px-5 sm:py-8 lg:px-8">
        <div className="mb-5 overflow-hidden rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] p-4 shadow-[0_16px_40px_rgba(16,37,26,0.07)] sm:mb-7 sm:rounded-[28px] sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b9dfc6] bg-[var(--h-green-soft)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[1.4px] text-[var(--h-green-text)]">
            <Building2 className="h-3.5 w-3.5" />
            {t("company.partners")}
          </span>
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-[var(--h-ink)] sm:text-3xl">
            {t("company.all")}
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-[var(--h-muted)] sm:text-sm">
            {t("company.lead")}
          </p>
        </div>

        {isLoading && (
          <p className="text-sm text-[#6d7a73]">{t("details.loading")}</p>
        )}
        {isError && (
          <p className="text-sm text-red-600">
            {t("company.loadError")}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {companies.map((company, index) => {
            const rank = index + 1;
            const rating = toMoneyNumber(company.ratingAvg, 0);
            const carsCount = company._count?.cars ?? 0;

            return (
              <Link
                key={company.id}
                href={`/kompaniyalar/${company.id}`}
                className="group relative overflow-hidden rounded-[16px] border border-[var(--h-line)] bg-[var(--h-card)] no-underline shadow-[0_8px_22px_rgba(16,37,26,0.07)] transition duration-300 hover:-translate-y-1 hover:border-[#b9dfc6] hover:shadow-[0_20px_48px_rgba(0,134,62,0.14)] sm:rounded-[24px]"
              >
                <div className="relative h-[118px] overflow-hidden bg-[var(--h-green-soft)] sm:h-[148px]">
                  <div className="absolute inset-[7px] z-[1] overflow-hidden rounded-[14px] border-2 border-white shadow-[0_6px_16px_rgba(16,37,26,0.1)] ring-1 ring-[#d7e8dd] transition duration-300 group-hover:scale-[1.02] sm:inset-[10px] sm:rounded-[18px]">
                    <CompanyLogoMark
                      logoUrl={company.logoUrl}
                      name={company.name}
                      variant="banner"
                    />
                  </div>

                  <span className="absolute left-1.5 top-1.5 z-[2] inline-flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-[#00863e] shadow-sm ring-1 ring-[#b9dfc6] sm:left-3 sm:top-3 sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[10px]">
                    <BadgeCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span className="sm:hidden">{t("company.top")}</span>
                    <span className="hidden sm:inline">{t("details.company")}</span>
                  </span>

                  <span
                    className={`absolute right-1.5 top-1.5 z-[2] flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold shadow-sm sm:right-3 sm:top-3 sm:h-8 sm:min-w-8 sm:px-2 sm:text-xs ${rankStyle(rank)}`}
                  >
                    #{rank}
                  </span>
                </div>

                <div className="relative px-2 pb-2.5 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3">
                  <div className="mb-1.5 flex items-start justify-between gap-1 sm:mb-3 sm:gap-2">
                    <h2 className="m-0 min-w-0 flex-1 truncate text-[13px] font-extrabold text-[var(--h-ink)] transition group-hover:text-[var(--h-green-text)] sm:text-lg">
                      {company.name}
                    </h2>
                    <div className="shrink-0 rounded-lg bg-[#f6faf7] px-1.5 py-1 text-center ring-1 ring-[#eaf6ef] sm:rounded-xl sm:px-2.5 sm:py-1.5">
                      <p className="m-0 text-[8px] font-bold uppercase text-[#8a9690] sm:text-[10px]">
                        {t("company.rating")}
                      </p>
                      <p className="m-0 text-sm font-extrabold leading-none text-[#1f2d25] sm:text-base">
                        {rating.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-1 flex items-center gap-1 sm:mt-2 sm:gap-2">
                    <Stars value={rating} />
                    <span className="text-[10px] font-semibold text-[#8a9690] sm:text-xs">
                      {t("company.reviews", { n: company.ratingCount })}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1 sm:mt-3 sm:gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf6ef] px-1.5 py-0.5 text-[10px] font-bold text-[#00863e] sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
                      <Car className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      {t("company.carsCount", { n: carsCount })}
                    </span>
                    {pickUsableAddress(company.address) && (
                      <span className="inline-flex max-w-full items-center gap-0.5 truncate rounded-full bg-[#f3f5f4] px-1.5 py-0.5 text-[10px] font-semibold text-[#5a675f] sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[11px]">
                        <MapPin className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                        <span className="truncate">
                          {pickUsableAddress(company.address)}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-[#eef2f0] pt-2 sm:mt-4 sm:pt-3">
                    <span className="text-[10px] font-semibold text-[#8a9690] sm:text-xs">
                      Ochish
                    </span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#00863e] text-white shadow-[0_6px_14px_rgba(0,134,62,0.28)] transition group-hover:translate-x-0.5 sm:h-8 sm:w-8">
                      <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
