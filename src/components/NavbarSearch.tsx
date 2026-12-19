"use client";

import { ChevronLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useBrandModels, useBrands } from "../hooks/use-brands";
import { useRegions } from "../hooks/use-regions";
import { brandLabel } from "../lib/media";

type Step = "region" | "brand" | "model";

export default function NavbarSearch({
  className = "",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("region");
  const [query, setQuery] = useState("");
  const [regionId, setRegionId] = useState<string>();
  const [regionName, setRegionName] = useState("");
  const [brandId, setBrandId] = useState<string>();
  const [brandName, setBrandName] = useState("");

  const { data: regionsData, isLoading: regionsLoading } = useRegions();
  const { data: brandsData, isLoading: brandsLoading } = useBrands({
    limit: 500,
    enabled: step !== "region",
  });
  const { data: modelsData, isLoading: modelsLoading } = useBrandModels(
    step === "model" ? brandId : undefined,
    { limit: 1000 },
  );

  const regions = Array.isArray(regionsData) ? regionsData : [];
  const brands = brandsData?.items ?? [];
  const models = modelsData?.items ?? [];

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (step === "region") {
      return regions
        .map((region) => ({
          value: region.id,
          label: region.nameUz || region.name,
        }))
        .filter((item) => !q || item.label.toLowerCase().includes(q));
    }
    if (step === "brand") {
      return brands
        .map((brand) => ({
          value: brand.id,
          label: brandLabel(brand.name),
          brandName: brand.name,
        }))
        .filter((item) => !q || item.label.toLowerCase().includes(q));
    }
    return models
      .map((model) => ({
        value: model.name,
        label: model.name,
      }))
      .filter((item) => !q || item.label.toLowerCase().includes(q));
  }, [step, regions, brands, models, query]);

  const reset = () => {
    setStep("region");
    setQuery("");
    setRegionId(undefined);
    setRegionName("");
    setBrandId(undefined);
    setBrandName("");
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
    setOpen(false);
    reset();
  };

  useEffect(() => {
    if (step !== "model" || !brandId || modelsLoading) return;
    if (models.length === 0) {
      goCars({ regionId, brand: brandName });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, brandId, modelsLoading, models.length]);

  const pickOption = (item: {
    value: string;
    label: string;
    brandName?: string;
  }) => {
    if (step === "region") {
      setRegionId(item.value);
      setRegionName(item.label);
      setQuery("");
      setStep("brand");
      setOpen(true);
      return;
    }
    if (step === "brand") {
      setBrandId(item.value);
      setBrandName(item.brandName || item.label);
      setQuery("");
      setStep("model");
      setOpen(true);
      return;
    }
    goCars({
      regionId,
      brand: brandName,
      model: item.value,
    });
  };

  const goBack = () => {
    if (step === "model") {
      setBrandId(undefined);
      setBrandName("");
      setQuery("");
      setStep("brand");
      setOpen(true);
      return;
    }
    if (step === "brand") {
      setRegionId(undefined);
      setRegionName("");
      setBrandId(undefined);
      setBrandName("");
      setQuery("");
      setStep("region");
      setOpen(true);
    }
  };

  const placeholder = !regionName
    ? "Viloyat tanlang"
    : !brandName
      ? "Brand tanlang"
      : "Model tanlang";

  const loading =
    (step === "region" && regionsLoading) ||
    (step === "brand" && brandsLoading) ||
    (step === "model" && modelsLoading);

  return (
    <div className="relative z-40 isolate">
      {open ? (
        <button
          type="button"
          aria-label="Yopish"
          className="fixed inset-0 z-0 bg-transparent"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div
        className={`relative z-20 flex w-full min-w-0 items-center gap-2.5 rounded-2xl border border-[#e2e7e4] bg-white px-3.5 py-2.5 transition-all focus-within:border-[#00863e]/45 focus-within:shadow-[0_0_0_3px_rgba(0,134,62,0.1)] hover:border-[#c9d4ce] ${className}`}
      >
        {step === "region" ? (
          <Search className="h-4 w-4 shrink-0 text-[#7a8780]" aria-hidden />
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
              step === "model" ? "Brandga qaytish" : "Viloyatga qaytish"
            }
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
          </button>
        )}

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="relative z-30 min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] font-medium text-[#1c2a22] outline-none placeholder:text-[#8d9892]"
          autoComplete="off"
          inputMode="search"
        />

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(true);
          }}
          className="relative z-30 inline-flex h-7 shrink-0 items-center rounded-full bg-[#00863e] px-2.5 text-[11px] font-bold text-white"
        >
          Topish
        </button>
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+16px)] z-30 max-h-[min(42vh,280px)] overflow-hidden rounded-2xl border border-[#e2e7e4] bg-white shadow-[0_16px_40px_rgba(16,37,26,0.22)]">
          <div className="max-h-[min(42vh,280px)] overflow-y-auto overscroll-contain bg-white p-1.5 [-webkit-overflow-scrolling:touch] [touch-action:pan-y]">
          {loading ? (
            <p className="px-3 py-4 text-center text-sm text-[#6d7a73]">
              Yuklanmoqda...
            </p>
          ) : options.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-[#6d7a73]">
              Topilmadi
            </p>
          ) : (
            options.map((item) => (
              <button
                key={`${step}-${item.value}`}
                type="button"
                onClick={() => pickOption(item)}
                className="flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-[#1c2a22] hover:bg-[#eaf6ef] active:bg-[#d7e8dd]"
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
