"use client";

import { ChevronLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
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
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("region");
  const [query, setQuery] = useState("");
  const [regionId, setRegionId] = useState<string>();
  const [regionName, setRegionName] = useState("");
  const [brandId, setBrandId] = useState<string>();
  const [brandName, setBrandName] = useState("");
  const [menuRect, setMenuRect] = useState<DOMRect | null>(null);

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

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const el = rootRef.current;
      if (!el) return;
      setMenuRect(el.getBoundingClientRect());
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;

    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const prev = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
    };

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    const allowInside = (target: EventTarget | null) => {
      const list = listRef.current;
      const root = rootRef.current;
      return Boolean(
        (list && target instanceof Node && list.contains(target)) ||
          (root && target instanceof Node && root.contains(target)),
      );
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!allowInside(e.target)) e.preventDefault();
    };
    const onWheel = (e: WheelEvent) => {
      if (!allowInside(e.target)) e.preventDefault();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!allowInside(e.target)) setOpen(false);
    };

    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      window.scrollTo(0, scrollY);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const placeholder = !regionName
    ? "Viloyat tanlang"
    : !brandName
      ? "Brand tanlang"
      : "Model tanlang";

  const loading =
    (step === "region" && regionsLoading) ||
    (step === "brand" && brandsLoading) ||
    (step === "model" && modelsLoading);

  const menu =
    open && menuRect && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={listRef}
            className="rent-search-menu fixed z-[3200] overflow-y-auto overscroll-contain rounded-2xl border border-[#e2e7e4] bg-white p-1.5 shadow-[0_16px_40px_rgba(16,37,26,0.18)]"
            style={{
              top: Math.min(menuRect.bottom + 8, window.innerHeight - 220),
              left: Math.max(12, menuRect.left),
              width: Math.min(menuRect.width, window.innerWidth - 24),
              maxHeight: "min(48vh, 320px)",
              WebkitOverflowScrolling: "touch",
              touchAction: "pan-y",
            }}
          >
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
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      ref={rootRef}
      className={`group flex w-full min-w-0 items-center gap-2.5 rounded-2xl border border-[#e2e7e4] bg-[#f5f7f6] px-3.5 py-2.5 transition-all focus-within:border-[#00863e]/45 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(0,134,62,0.1)] hover:border-[#c9d4ce] ${className}`}
    >
      {step === "region" ? (
        <Search
          className="h-4 w-4 shrink-0 text-[#7a8780] transition-colors group-focus-within:text-[#00863e]"
          aria-hidden
        />
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            goBack();
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#1f2d25] shadow-sm ring-1 ring-[#e2e7e4] transition hover:bg-[#eaf6ef] hover:text-[#00863e]"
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
        onClick={() => setOpen(true)}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] font-medium text-[#1c2a22] outline-none placeholder:text-[#8d9892]"
        autoComplete="off"
        inputMode="search"
      />

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-7 shrink-0 items-center rounded-full bg-[#00863e] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#006f35]"
      >
        Topish
      </button>

      {menu}
    </div>
  );
}
