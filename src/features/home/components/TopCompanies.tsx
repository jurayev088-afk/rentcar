"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Car,
  MapPin,
  Star,
} from "lucide-react";
import MobileSnapRow, { SnapPage } from "@/src/components/MobileSnapRow";
import CompanyLogoMark from "@/src/components/CompanyLogoMark";
import { toMoneyNumber } from "@/src/lib/format";
import type { HomeData } from "@/src/types/api";
import { pickUsableAddress } from "@/src/lib/yandex-navigation";
import { useLocale } from "@/src/i18n/LocaleProvider";

const shell =
  "mx-auto w-[min(calc(100%-80px),944px)] max-[860px]:w-[min(calc(100%-40px),760px)] max-[365px]:w-[calc(100%-28px)] lg:w-[min(calc(100%-8vw),1440px)]";

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index + 1 <= Math.round(value);
        return (
          <Star
            key={index}
            className={`h-3 w-3 ${
              filled
                ? "fill-[#f5b301] text-[#f5b301]"
                : "text-[var(--h-line)]"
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

function CompanyCard({
  company,
  rank,
}: {
  company: NonNullable<HomeData["topCompanies"]>[number];
  rank: number;
}) {
  const { t } = useLocale();
  const rating = toMoneyNumber(company.ratingAvg, 0);
  const carsCount = company._count?.cars ?? 0;

  return (
    <Link
      href={`/kompaniyalar/${company.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[18px] border border-[var(--h-line)] bg-[var(--h-card)] no-underline shadow-[0_8px_22px_rgba(16,37,26,0.08)] active:opacity-95 sm:transition sm:hover:border-[#00863e]/50"
    >
      <div className="relative h-[118px] overflow-hidden bg-[var(--h-green-soft)] sm:h-[132px]">
        <div className="absolute inset-[7px] z-[1] overflow-hidden rounded-[14px] border-2 border-[var(--h-card)] shadow-[0_6px_16px_rgba(16,37,26,0.12)] ring-1 ring-[var(--h-line)]">
          <CompanyLogoMark
            logoUrl={company.logoUrl}
            name={company.name}
            variant="banner"
          />
        </div>

        <span className="absolute left-2 top-2 z-[2] inline-flex items-center gap-0.5 rounded-full bg-[var(--h-card)]/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--h-green-text)] shadow-sm ring-1 ring-[#00863e]/40">
          <BadgeCheck className="h-2.5 w-2.5" aria-hidden />
          Top
        </span>

        <span
          className={`absolute right-2 top-2 z-[2] flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold shadow-sm ${rankStyle(rank)}`}
        >
          #{rank}
        </span>
      </div>

      <div className="relative flex flex-1 flex-col px-2.5 pb-2.5 pt-2.5 sm:px-3 sm:pb-3">
        <div className="mb-1.5 flex items-start justify-between gap-1.5">
          <h3 className="m-0 min-w-0 flex-1 truncate text-[13px] font-extrabold tracking-tight text-[var(--h-ink)] transition group-hover:text-[var(--h-green-text)] sm:text-sm">
            {company.name}
          </h3>
          <div className="shrink-0 rounded-lg bg-[var(--h-green-soft)] px-1.5 py-1 text-center ring-1 ring-[var(--h-line)]">
            <p className="m-0 text-[8px] font-bold uppercase tracking-wide text-[var(--h-muted)]">
              {t("home.rating")}
            </p>
            <p className="m-0 text-sm font-extrabold leading-none text-[var(--h-ink)]">
              {rating.toFixed(1)}
            </p>
          </div>
        </div>

        <div className="mt-1 flex items-center gap-1.5">
          <Stars value={rating} />
          <span className="text-[10px] font-semibold text-[#8a9690]">
            {company.ratingCount}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--h-green-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--h-green-text)]">
            <Car className="h-2.5 w-2.5" aria-hidden />
            {carsCount} ta
          </span>
          {pickUsableAddress(company.address) && (
            <span className="inline-flex max-w-full items-center gap-0.5 truncate rounded-full bg-[var(--h-green-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--h-muted)]">
              <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden />
              <span className="truncate">{pickUsableAddress(company.address)}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function chunkPairs<T>(items: T[]): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    pages.push(items.slice(i, i + 2));
  }
  return pages;
}

export default function TopCompanies({
  data,
}: {
  data: HomeData;
}) {
  const { t } = useLocale();
  const companies = (data.topCompanies ?? []).slice(0, 5);
  const pages = chunkPairs(companies);

  return (
    <section
      id="top-companies"
      className="relative scroll-mt-24 overflow-hidden bg-[var(--h-bg)] py-[clamp(24px,3vw,44px)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(0,134,62,0.14),_transparent_55%)]"
      />

      <div className={`relative ${shell}`}>
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
          <h2 className="m-0 text-[22px] font-bold leading-[1.15] tracking-[-0.03em] text-[var(--h-ink)] sm:text-[25px]">
            {t("home.topCompanies")}
          </h2>
          <Link
            href="/kompaniyalar"
            className="inline-flex cursor-pointer shrink-0 items-center gap-1.5 text-sm font-bold text-[var(--h-green-text)] no-underline hover:underline"
          >
            {t("home.all")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {companies.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--h-line)] bg-[var(--h-card)] px-4 py-6 text-sm text-[var(--h-muted)]">
            {t("home.emptyCompanies")}
          </p>
        ) : (
          <>
            {/* Mobile: 2 tadan snap-scroll */}
            <div className="sm:hidden">
              <MobileSnapRow>
                {pages.map((pair, pageIndex) => (
                  <SnapPage key={`page-${pageIndex}`}>
                    {pair.map((company, i) => (
                      <div key={company.id} className="min-w-0 flex-1">
                        <CompanyCard
                          company={company}
                          rank={pageIndex * 2 + i + 1}
                        />
                      </div>
                    ))}
                    {pair.length === 1 && <div className="min-w-0 flex-1" />}
                  </SnapPage>
                ))}
              </MobileSnapRow>
            </div>

            {/* Desktop grid */}
            <div className="hidden grid-cols-2 gap-2.5 sm:grid sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {companies.map((company, index) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  rank={index + 1}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
