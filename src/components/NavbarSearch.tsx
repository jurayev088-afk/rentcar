"use client";

import { ChevronLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBrandModels, useBrands } from "../hooks/use-brands";
import { useRegions } from "../hooks/use-regions";
import { isLatinCatalogName, isListedBrandName } from "../lib/static-catalog";
import { brandLabel } from "../lib/media";
import { useLocale } from "../i18n/LocaleProvider";
import { localizedName } from "../i18n/locales";

type Step = "region" | "brand" | "model";

type Option = { value: string; label: string; brandName?: string };

export default function NavbarSearch({
  className = "",
}: {
  className?: string;
}) {
  const router = useRouter();
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("region");
  const [query, setQuery] = useState("");
  const [regionId, setRegionId] = useState<string>();
  const [regionName, setRegionName] = useState("");
  const [brandId, setBrandId] = useState<string>();
  const [brandName, setBrandName] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { data: regionsData, isLoading: regionsLoading } = useRegions();
  const { data: brandsData, isLoading: brandsLoading } = useBrands({
    limit: 500,
    enabled: step === "brand",
  });
  const { data: modelsData, isLoading: modelsLoading } = useBrandModels(
    step === "model" ? brandId : undefined,
    { limit: 1000 },
  );

  const regions = Array.isArray(regionsData) ? regionsData : [];
  const brands = brandsData?.items ?? [];
  const models = modelsData?.items ?? [];

  const q = query.trim().toLowerCase();

  const regionOptions = useMemo<Option[]>(
    () =>
      regions
        .map((region) => ({
          value: region.id,
          label: localizedName(region, locale),
        }))
        .filter(
          (item) =>
            (locale !== "uz" || isLatinCatalogName(item.label)) &&
            (!q || item.label.toLowerCase().includes(q)),
        ),
    [regions, q, locale],
  );

  const brandOptions = useMemo<Option[]>(
    () =>
      brands
        .filter((brand) => isListedBrandName(brand.name))
        .map((brand) => ({
          value: brand.id,
          label: brandLabel(brand.name),
          brandName: brand.name,
        }))
        .filter((item) => !q || item.label.toLowerCase().includes(q)),
    [brands, q],
  );

  const modelOptions = useMemo<Option[]>(
    () =>
      models
        .filter((model) => isLatinCatalogName(model.name))
        .map((model) => ({
          value: model.name,
          label: model.name,
        }))
        .filter((item) => !q || item.label.toLowerCase().includes(q)),
    [models, q],
  );

  const reset = () => {
    setStep("region");
    setQuery("");
    setRegionId(undefined);
    setRegionName("");
    setBrandId(undefined);
    setBrandName("");
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const goCars = (params: {
    regionId?: string;
    brand?: string;
    model?: string;
  }) => {
    const next = new URLSearchParams();
    if (params.regionId) next.set("regionId", params.regionId);
    if (params.brand) next.set("brand", params.brand);
    if (params.model) next.set("model", params.model);
    const qs = next.toString();
    router.push(qs ? `/cars?${qs}` : "/cars");
    close();
  };

  useEffect(() => {
    if (step !== "model" || !brandId || modelsLoading) return;
    if (models.length === 0) {
      goCars({ regionId, brand: brandName });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, brandId, modelsLoading, models.length]);

  useEffect(() => {
    if (!open) return;
    if (step === "region") {
      inputRef.current?.blur();
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
      return;
    }
    inputRef.current?.focus();
  }, [open, step]);

  const pickRegion = (item: Option) => {
    setRegionId(item.value);
    setRegionName(item.label);
    setBrandId(undefined);
    setBrandName("");
    setQuery("");
    setStep("brand");
    setOpen(true);
  };

  const pickBrand = (item: Option) => {
    setBrandId(item.value);
    setBrandName(item.brandName || item.label);
    setQuery("");
    setStep("model");
    setOpen(true);
  };

  const goBack = () => {
    setQuery("");
    if (step === "model") {
      setBrandId(undefined);
      setBrandName("");
      setStep("brand");
      setOpen(true);
      return;
    }
    if (step === "brand") {
      setBrandId(undefined);
      setBrandName("");
      setStep("region");
      setOpen(true);
    }
  };

  const placeholder =
    step === "region"
      ? t("search.pickRegion")
      : step === "brand"
        ? t("search.pickBrand")
        : t("search.pickModel");

  const loading =
    (step === "region" && regionsLoading) ||
    (step === "brand" && brandsLoading) ||
    (step === "model" && modelsLoading);

  const options =
    step === "region"
      ? regionOptions
      : step === "brand"
        ? brandOptions
        : modelOptions;

  const onPick = (item: Option) => {
    if (step === "region") pickRegion(item);
    else if (step === "brand") pickBrand(item);
    else {
      goCars({
        regionId,
        brand: brandName,
        model: item.value,
      });
    }
  };

  const onFind = () => {
    if (regionId) {
      goCars({
        regionId,
        brand: brandName || undefined,
      });
      return;
    }
    setOpen(true);
  };

  return (
    <div className="relative z-40 isolate">
      {open ? (
        <button
          type="button"
          aria-label={t("search.close")}
          className="fixed inset-0 z-0 bg-transparent"
          onClick={close}
        />
      ) : null}

      <div
        className={`relative z-20 flex w-full min-w-0 items-center gap-2.5 rounded-2xl border border-[#e2e7e4] bg-white px-3.5 py-2.5 transition-all focus-within:border-[#00863e]/45 focus-within:shadow-[0_0_0_3px_rgba(0,134,62,0.1)] hover:border-[#c9d4ce] ${className}`}
      >
        {step === "region" ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative z-30 flex h-8 w-8 shrink-0 items-center justify-center text-[#7a8780]"
            aria-label={t("search.pickRegion")}
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goBack();
            }}
            className="relative z-30 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f7f6] text-[#1f2d25] ring-1 ring-[#e2e7e4]"
            aria-label={
              step === "model" ? t("search.backBrand") : t("search.backRegion")
            }
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
          </button>
        )}

        {step === "region" ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative z-30 min-w-0 flex-1 truncate bg-transparent p-0 text-left text-[13px] font-medium text-[#1c2a22]"
          >
            {regionName || (
              <span className="text-[#8d9892]">{placeholder}</span>
            )}
          </button>
        ) : (
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onFind();
              }
            }}
            placeholder={placeholder}
            className="relative z-30 min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] font-medium text-[#1c2a22] outline-none placeholder:text-[#8d9892]"
            autoComplete="off"
            inputMode="search"
            enterKeyHint="search"
          />
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onFind();
          }}
          className="relative z-30 inline-flex h-7 shrink-0 items-center rounded-full bg-[#00863e] px-2.5 text-[11px] font-bold text-white"
        >
          {t("search.find")}
        </button>
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+2px)] z-[80] overflow-hidden rounded-2xl border border-[#e2e7e4] bg-[var(--h-card)] shadow-[0_16px_40px_rgba(16,37,26,0.22)]">
          {step !== "region" && regionName ? (
            <p className="truncate border-b border-[#eef2f0] px-3 py-2 text-[11px] font-semibold text-[#00863e]">
              {regionName}
              {brandName ? ` · ${brandLabel(brandName)}` : ""}
            </p>
          ) : (
            <p className="border-b border-[#eef2f0] px-3 py-2 text-[11px] font-semibold text-[#6d7a73]">
              {t("search.regions")}
            </p>
          )}
          <div
            key={step}
            ref={(el) => {
              if (el) el.scrollTop = 0;
            }}
            className="max-h-[calc(6*2.5rem)] overflow-y-auto overscroll-contain bg-[var(--h-card)] px-1.5 py-0.5 [-webkit-overflow-scrolling:touch] [touch-action:pan-y]"
          >
            {loading ? (
              <p className="px-3 py-4 text-center text-sm text-[#6d7a73]">
                {t("search.loading")}
              </p>
            ) : options.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-[#6d7a73]">
                {t("search.empty")}
              </p>
            ) : (
              options.map((item) => (
                <button
                  key={`${step}-${item.value}`}
                  type="button"
                  onClick={() => onPick(item)}
                  className="flex h-10 w-full items-center rounded-xl px-3 text-left text-[14px] font-medium text-[#1c2a22] hover:bg-[#eaf6ef] active:bg-[#d7e8dd]"
                >
                  {item.label}
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
