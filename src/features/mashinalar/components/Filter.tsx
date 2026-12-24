"use client";

import { Checkbox, Slider } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ListFilter, X } from "lucide-react";
import { useBrands } from "@/src/hooks/use-brands";
import { useCategories } from "@/src/hooks/use-categories";
import { formatMoneyAmount } from "@/src/lib/format";
import { brandLabel } from "@/src/lib/media";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { categoryLabel } from "@/src/i18n/category-label";
import type { MessageKey } from "@/src/i18n/dictionaries";

/** Eski importlar uchun */
export const carCategory = [
  { label: "Byudjetli", value: "BYUDJETLI" },
  { label: "Sedan", value: "SEDAN" },
  { label: "Krossover", value: "KROSSOVER" },
  { label: "Miniven", value: "MINIVEN" },
  { label: "Coupe", value: "COUPE" },
  { label: "Elektromobil", value: "ELEKTROMOBIL" },
  { label: "Gibrid", value: "GIBRID" },
  { label: "Premium", value: "PREMIUM" },
];

const PRICE_MIN = 100_000;
const PRICE_MAX = 15_000_000;
const PRICE_STEP = 50_000;

export type KmFilter = "all" | "limit" | "unlimited";
export type LicenseFilter = "all" | "none" | "required";

export type AppliedFilters = {
  categories: string[];
  brands: string[];
  minPrice: number;
  maxPrice: number;
  km: KmFilter;
  license: LicenseFilter;
};

const EMPTY: AppliedFilters = {
  categories: [],
  brands: [],
  minPrice: PRICE_MIN,
  maxPrice: PRICE_MAX,
  km: "all",
  license: "all",
};

function sameList(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const sa = [...a].map((x) => x.toLowerCase()).sort();
  const sb = [...b].map((x) => x.toLowerCase()).sort();
  return sa.every((v, i) => v === sb[i]);
}

function activeCount(applied: AppliedFilters) {
  let n = 0;
  n += applied.categories.length;
  n += applied.brands.length;
  if (applied.minPrice !== PRICE_MIN || applied.maxPrice !== PRICE_MAX) n += 1;
  if (applied.km !== "all") n += 1;
  if (applied.license !== "all") n += 1;
  return n;
}

type CategoryRow = { id: string; label: string };

/** Filtr → /cars URL (server pagination uchun) */
function buildCarsUrl(next: AppliedFilters) {
  const params = new URLSearchParams();

  if (next.brands.length === 1) {
    params.set("brand", next.brands[0]);
  } else if (next.brands.length > 1) {
    params.set("brand", next.brands[0]);
  }

  if (next.categories.length >= 1) {
    params.set("categoryId", next.categories[0]);
  }

  if (next.minPrice > PRICE_MIN) params.set("minPrice", String(next.minPrice));
  if (next.maxPrice < PRICE_MAX) params.set("maxPrice", String(next.maxPrice));
  if (next.km === "limit") params.set("km", "limit");
  if (next.km === "unlimited") params.set("km", "unlimited");
  if (next.license === "none") params.set("license", "none");
  if (next.license === "required") params.set("license", "required");

  const qs = params.toString();
  return qs ? `/cars?${qs}` : "/cars";
}

const FALLBACK_CATS: { value: string; key: MessageKey }[] = [
  { value: "BYUDJETLI", key: "cat.byudjet" },
  { value: "SEDAN", key: "cat.sedan" },
  { value: "KROSSOVER", key: "cat.krossover" },
  { value: "MINIVEN", key: "cat.miniven" },
  { value: "COUPE", key: "cat.kupe" },
  { value: "ELEKTROMOBIL", key: "cat.elektro" },
  { value: "GIBRID", key: "cat.gibrid" },
  { value: "PREMIUM", key: "cat.premium" },
];

export default function Filter() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlBrand = searchParams.get("brand") || undefined;
  const urlMin = searchParams.get("minPrice");
  const urlMax = searchParams.get("maxPrice");
  const urlKm = searchParams.get("km");
  const urlLicense = searchParams.get("license");
  const urlCategoryId = searchParams.get("categoryId") || undefined;
  const [open, setOpen] = useState(false);
  const filterDrivenRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const formatPrice = (value: number) => formatMoneyAmount(value);

  const { data: brandsPage } = useBrands({ limit: 500 });
  const { data: categoriesData = [] } = useCategories();

  const categoryRows: CategoryRow[] = useMemo(
    () =>
      (Array.isArray(categoriesData) ? categoriesData : []).map((c) => ({
        id: c.id,
        label: categoryLabel(c, locale, t),
      })),
    [categoriesData, locale, t],
  );

  const brandOptions = useMemo(
    () =>
      (brandsPage?.items ?? []).map((brand) => ({
        label: brandLabel(brand.name),
        value: brand.name,
      })),
    [brandsPage?.items],
  );

  const categoryOptions = useMemo(
    () =>
      categoryRows.length
        ? categoryRows.map((c) => ({ label: c.label, value: c.id }))
        : FALLBACK_CATS.map((c) => ({ label: t(c.key), value: c.value })),
    [categoryRows, t],
  );

  const initialFromUrl = useMemo((): AppliedFilters => {
    return {
      categories: urlCategoryId ? [urlCategoryId] : [],
      brands: urlBrand ? [urlBrand] : [],
      minPrice: urlMin ? Number(urlMin) || PRICE_MIN : PRICE_MIN,
      maxPrice: urlMax ? Number(urlMax) || PRICE_MAX : PRICE_MAX,
      km:
        urlKm === "limit"
          ? "limit"
          : urlKm === "unlimited"
            ? "unlimited"
            : "all",
      license:
        urlLicense === "none"
          ? "none"
          : urlLicense === "required"
            ? "required"
            : "all",
    };
  }, [urlBrand, urlCategoryId, urlKm, urlLicense, urlMax, urlMin]);

  const [draftCategories, setDraftCategories] = useState<string[]>(
    initialFromUrl.categories,
  );
  const [draftBrands, setDraftBrands] = useState<string[]>(
    initialFromUrl.brands,
  );
  const [draftPrice, setDraftPrice] = useState<[number, number]>([
    initialFromUrl.minPrice,
    initialFromUrl.maxPrice,
  ]);
  const [draftKm, setDraftKm] = useState<KmFilter>(initialFromUrl.km);
  const [draftLicense, setDraftLicense] = useState<LicenseFilter>(
    initialFromUrl.license,
  );
  const [applied, setApplied] = useState<AppliedFilters>(initialFromUrl);

  const isDirty =
    !sameList(draftCategories, applied.categories) ||
    !sameList(draftBrands, applied.brands) ||
    draftPrice[0] !== applied.minPrice ||
    draftPrice[1] !== applied.maxPrice ||
    draftKm !== applied.km ||
    draftLicense !== applied.license;

  const appliedCount = activeCount(applied);

  const applyAll = useCallback(() => {
    const next: AppliedFilters = {
      categories: [...draftCategories],
      brands: [...draftBrands],
      minPrice: draftPrice[0],
      maxPrice: draftPrice[1],
      km: draftKm,
      license: draftLicense,
    };
    filterDrivenRef.current = true;
    setApplied(next);
    router.replace(buildCarsUrl(next));
    setOpen(false);
  }, [draftBrands, draftCategories, draftKm, draftLicense, draftPrice, router]);

  // Home / tashqi URL o‘zgarsa filtrni sync
  useEffect(() => {
    if (filterDrivenRef.current) {
      filterDrivenRef.current = false;
      return;
    }
    setDraftCategories(initialFromUrl.categories);
    setDraftBrands(initialFromUrl.brands);
    setDraftPrice([initialFromUrl.minPrice, initialFromUrl.maxPrice]);
    setDraftKm(initialFromUrl.km);
    setDraftLicense(initialFromUrl.license);
    setApplied(initialFromUrl);
  }, [initialFromUrl]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const syncHeight = () => {
      const el = sheetRef.current;
      if (!el) return;
      const h = window.visualViewport?.height ?? window.innerHeight;
      el.style.height = `${Math.round(h)}px`;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    syncHeight();
    window.addEventListener("keydown", onKey);
    window.visualViewport?.addEventListener("resize", syncHeight);
    window.visualViewport?.addEventListener("scroll", syncHeight);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.visualViewport?.removeEventListener("resize", syncHeight);
      window.visualViewport?.removeEventListener("scroll", syncHeight);
    };
  }, [open]);

  const resetFilters = () => {
    filterDrivenRef.current = true;
    setDraftCategories([]);
    setDraftBrands([]);
    setDraftPrice([PRICE_MIN, PRICE_MAX]);
    setDraftKm("all");
    setDraftLicense("all");
    setApplied(EMPTY);
    router.replace("/cars");
  };

  const header = (
    <div className="flex items-center justify-between border-b border-[var(--h-line)] pb-2.5">
      <h2 className="text-sm font-bold text-[var(--h-ink)]">{t("filter.filters")}</h2>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={resetFilters}
          className="cursor-pointer text-xs font-semibold text-[#00863e] transition hover:text-[#006f35]"
        >
          {t("common.clear")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--h-line)] bg-[var(--h-green-soft)] text-[#3f4b44] transition hover:border-[#b9dfc6] hover:text-[#00863e] lg:hidden"
          aria-label={t("filter.close")}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  const body = (
    <>
      <section className="border-b border-[var(--h-line)] py-3">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]">
          {t("filter.type")}
        </h3>
        <div className="max-h-40 overflow-y-auto pr-0.5">
          <Checkbox.Group
            className="flex flex-col gap-1.5 text-[13px]"
            options={categoryOptions}
            value={draftCategories}
            onChange={(vals) => setDraftCategories(vals as string[])}
          />
        </div>
      </section>

      <section className="border-b border-[var(--h-line)] py-3">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]">
          {t("filter.brand")}
        </h3>
        <div className="max-h-40 overflow-y-auto pr-0.5">
          <Checkbox.Group
            className="flex flex-col gap-1.5 text-[13px]"
            options={brandOptions}
            value={draftBrands}
            onChange={(vals) => setDraftBrands(vals as string[])}
          />
        </div>
      </section>

      <section className="border-b border-[var(--h-line)] py-3">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]">
          {t("filter.kmDay")}
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["all", t("filter.kmAll")],
              ["limit", t("filter.kmLimit")],
              ["unlimited", t("filter.kmUnlimited")],
            ] as const
          ).map(([value, label]) => {
            const active = draftKm === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDraftKm(value)}
                className={`h-9 rounded-lg border text-[12px] font-bold transition ${
                  active
                    ? "border-[#00863e] bg-[#00863e] text-white"
                    : "border-[var(--h-line)] bg-[var(--h-card)] text-[var(--h-ink)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="border-b border-[var(--h-line)] py-3">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]">
          {t("filter.license")}
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["all", t("filter.kmAll")],
              ["none", t("filter.licenseNone")],
              ["required", t("filter.licenseRequired")],
            ] as const
          ).map(([value, label]) => {
            const active = draftLicense === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDraftLicense(value)}
                className={`h-9 rounded-lg border text-[12px] font-bold transition ${
                  active
                    ? "border-[#00863e] bg-[#00863e] text-white"
                    : "border-[var(--h-line)] bg-[var(--h-card)] text-[var(--h-ink)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="relative py-3">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]">
          {t("filter.priceDay")}
        </h3>

        <div className="mb-2 grid grid-cols-2 gap-1.5">
          <label className="block">
            <span className="mb-0.5 block text-[10px] text-[#8d9892]">{t("filter.from")}</span>
            <input
              type="number"
              min={PRICE_MIN}
              max={draftPrice[1]}
              step={PRICE_STEP}
              value={draftPrice[0]}
              onChange={(e) => {
                const v = Number(e.target.value) || PRICE_MIN;
                setDraftPrice([
                  Math.min(Math.max(v, PRICE_MIN), draftPrice[1]),
                  draftPrice[1],
                ]);
              }}
              className="h-9 w-full rounded-lg border border-[var(--h-line)] px-2 text-xs text-[var(--h-ink)] outline-none focus:border-[#00863e]"
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] text-[#8d9892]">{t("filter.to")}</span>
            <input
              type="number"
              min={draftPrice[0]}
              max={PRICE_MAX}
              step={PRICE_STEP}
              value={draftPrice[1]}
              onChange={(e) => {
                const v = Number(e.target.value) || PRICE_MAX;
                setDraftPrice([
                  draftPrice[0],
                  Math.max(Math.min(v, PRICE_MAX), draftPrice[0]),
                ]);
              }}
              className="h-9 w-full rounded-lg border border-[var(--h-line)] px-2 text-xs text-[var(--h-ink)] outline-none focus:border-[#00863e]"
            />
          </label>
        </div>

        <Slider
          range
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          value={draftPrice}
          onChange={(value) => {
            if (Array.isArray(value)) setDraftPrice([value[0], value[1]]);
          }}
          tooltip={{
            formatter: (value) => `${formatPrice(value ?? 0)} ${t("car.som")}`,
          }}
          styles={{
            track: { background: "#00863e" },
            rail: { background: "#e5e9e7" },
          }}
        />
        <div className="mt-2 flex justify-between text-[11px] text-[#8d9892]">
          <span>{formatPrice(PRICE_MIN)}</span>
          <span>
            {formatPrice(PRICE_MAX)} {t("car.som")}
          </span>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#00863e]">
          {formatPrice(draftPrice[0])} – {formatPrice(draftPrice[1])} {t("car.som")}
        </p>

        {isDirty && (
          <button
            type="button"
            onClick={applyAll}
            className="mt-3 hidden w-full cursor-pointer items-center justify-center rounded-lg bg-[#00863e] px-3 py-2 text-xs font-bold text-white shadow-[0_6px_14px_rgba(0,134,62,0.24)] transition hover:bg-[#006f35] lg:inline-flex lg:absolute lg:right-0 lg:top-7 lg:z-30 lg:mt-0 lg:w-auto lg:translate-x-[calc(100%+10px)] lg:px-3 lg:py-1.5"
          >
            {t("filter.go")}
          </button>
        )}
      </section>
    </>
  );

  const applyBar = (
    <button
      type="button"
      onClick={applyAll}
      className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#00863e] px-4 py-3 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(0,134,62,0.28)]"
    >
      {t("filter.apply")}
    </button>
  );

  return (
    <>
      <div className="mb-1 flex w-full items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--h-line)] bg-[var(--h-card)] py-2 pl-2.5 pr-4 text-sm font-bold text-[var(--h-ink)] shadow-[0_4px_14px_rgba(16,37,26,0.06)] transition hover:border-[#b9dfc6] hover:bg-[var(--h-green-soft)]"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--h-line)] bg-[var(--h-green-soft)] text-[#26352d]">
            <ListFilter size={16} />
          </span>
          {t("filter.btn")}
          {appliedCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00863e] px-1.5 text-[11px] font-bold text-white">
              {appliedCount}
            </span>
          )}
        </button>
      </div>

      <aside className="relative z-20 hidden w-[220px] shrink-0 overflow-visible rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-3 shadow-[0_8px_24px_rgba(16,37,26,0.03)] lg:sticky lg:top-24 lg:block xl:w-[240px]">
        {header}
        {body}
      </aside>

      {open && (
        <div className="fixed inset-0 z-[100001] lg:hidden">
          <div
            ref={sheetRef}
            className="flex h-[100dvh] max-h-[100dvh] w-full flex-col bg-[var(--h-card)]"
            style={{ height: "100dvh" }}
          >
            <div className="shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
              {header}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
              {body}
            </div>
            <div className="shrink-0 border-t border-[var(--h-line)] bg-[var(--h-card)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {applyBar}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
