"use client";

import { Select } from "antd";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
  const [regionId, setRegionId] = useState<string>();
  const [regionName, setRegionName] = useState("");
  const [brandId, setBrandId] = useState<string>();
  const [brandName, setBrandName] = useState("");
  const keepOpenRef = useRef(false);

  const { data: regionsData, isLoading: regionsLoading } = useRegions();
  const { data: brandsData, isLoading: brandsLoading } = useBrands({
    limit: 500,
  });
  const { data: modelsData, isLoading: modelsLoading } = useBrandModels(
    brandId,
    { limit: 1000 },
  );

  const regions = Array.isArray(regionsData) ? regionsData : [];
  const brands = brandsData?.items ?? [];
  const models = modelsData?.items ?? [];

  const options = useMemo(() => {
    if (step === "region") {
      return regions.map((region) => ({
        value: region.id,
        label: region.nameUz || region.name,
      }));
    }

    if (step === "brand") {
      return brands.map((brand) => ({
        value: brand.id,
        label: brandLabel(brand.name),
        brandName: brand.name,
      }));
    }

    return models.map((model) => ({
      value: model.name,
      label: model.name,
    }));
  }, [step, regions, brands, models]);

  const reset = () => {
    setStep("region");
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
    const query = new URLSearchParams();
    if (params.regionId) query.set("regionId", params.regionId);
    if (params.brand) query.set("brand", params.brand);
    if (params.model) query.set("model", params.model);

    const qs = query.toString();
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

  const stayOpen = () => {
    keepOpenRef.current = true;
    window.requestAnimationFrame(() => setOpen(true));
  };

  const pickOption = (
    value: string,
    option: { label?: unknown; brandName?: string },
  ) => {
    const label = String(option.label ?? "");

    if (step === "region") {
      setRegionId(value);
      setRegionName(label);
      setStep("brand");
      stayOpen();
      return;
    }

    if (step === "brand") {
      setBrandId(value);
      setBrandName(option.brandName || label);
      setStep("model");
      stayOpen();
      return;
    }

    goCars({
      regionId,
      brand: brandName,
      model: value,
    });
  };

  const onOpenChange = (next: boolean) => {
    if (!next && keepOpenRef.current) {
      keepOpenRef.current = false;
      setOpen(true);
      return;
    }

    setOpen(next);
    if (next) window.dispatchEvent(new Event("rent-select-open"));
  };

  const placeholder = !regionName
    ? "Moshina qidirish"
    : !brandName
      ? `${regionName} · Brand tanlang`
      : `${regionName} · ${brandName} · Model tanlang`;

  const loading =
    (step === "region" && regionsLoading) ||
    (step === "brand" && brandsLoading) ||
    (step === "model" && modelsLoading);

  return (
    <label
      className={`group flex w-full min-w-0 cursor-text items-center gap-2.5 rounded-2xl border border-[#e2e7e4] bg-[#f5f7f6] px-3.5 py-2.5 transition-all focus-within:border-[#00863e]/45 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(0,134,62,0.1)] hover:border-[#c9d4ce] ${className}`}
    >
      <Search
        className="h-4 w-4 shrink-0 text-[#7a8780] transition-colors group-focus-within:text-[#00863e]"
        aria-hidden
      />
      <Select
        aria-label="Viloyat, brand, model"
        open={open}
        onOpenChange={onOpenChange}
        showSearch
        optionFilterProp="label"
        options={options}
        key={step}
        placeholder={placeholder}
        onSelect={(value, option) => {
          const picked = Array.isArray(option) ? option[0] : option;
          pickOption(String(value ?? ""), {
            label: picked?.label,
            brandName:
              picked && "brandName" in picked
                ? String(picked.brandName ?? "")
                : undefined,
          });
        }}
        loading={loading}
        suffixIcon={null}
        variant="borderless"
        popupMatchSelectWidth={280}
        listHeight={280}
        getPopupContainer={() => document.body}
        classNames={{ popup: { root: "rent-select-dropdown" } }}
        notFoundContent="Topilmadi"
        className="min-w-0 flex-1 !h-auto [&_.ant-select-selector]:!h-auto [&_.ant-select-selector]:!min-h-0 [&_.ant-select-selector]:!border-0 [&_.ant-select-selector]:!bg-transparent [&_.ant-select-selector]:!p-0 [&_.ant-select-selector]:!shadow-none [&_.ant-select-selection-search]:!inset-0 [&_.ant-select-selection-placeholder]:!text-[13px] [&_.ant-select-selection-placeholder]:!font-medium [&_.ant-select-selection-placeholder]:!text-[#8d9892] [&_.ant-select-selection-item]:!text-[13px] [&_.ant-select-selection-item]:!font-medium [&_.ant-select-selection-item]:!text-[#1c2a22]"
      />
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          window.dispatchEvent(new Event("rent-select-open"));
        }}
        className="inline-flex h-7 shrink-0 items-center rounded-full bg-[#00863e] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#006f35]"
      >
        Topish
      </button>
    </label>
  );
}
