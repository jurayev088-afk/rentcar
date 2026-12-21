"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, X } from "lucide-react";

import YandexRouteButton from "@/src/components/YandexRouteButton";
import { useLocale } from "@/src/i18n/LocaleProvider";

function MapLoading() {
  const { t } = useLocale();
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#eef2f0] text-xs font-medium text-[#8d9892]">
      {t("details.mapLoading")}
    </div>
  );
}

const CarLocationMap = dynamic(() => import("./CarLocationMap"), {
  ssr: false,
  loading: () => <MapLoading />,
});

interface CarLocationCardProps {
  lat: number;
  lng: number;
  title: string;
  address: string;
  hasCoords: boolean;
  /** Kompaniya manzili — GPS ishlamasa zaxira manzil sifatida ishlatiladi */
  companyAddress?: string | null;
}

export default function CarLocationCard({
  lat,
  lng,
  title,
  address,
  hasCoords,
  companyAddress,
}: CarLocationCardProps) {
  const { t } = useLocale();
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKey);
    };
  }, [fullscreen]);

  return (
    <section className="rounded-xl border border-white/80 bg-white p-2.5 shadow-[0_8px_18px_rgba(16,37,26,0.04)] sm:rounded-2xl sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-extrabold text-[#1f2d25] sm:text-base">
          {t("details.location")}
        </h2>
      </div>

      {hasCoords ? (
        <div className="relative mt-1.5 h-[120px] overflow-hidden rounded-lg border border-[#e5e9e7] bg-[#eef2f0] sm:mt-2.5 sm:h-[220px] sm:rounded-xl">
          <CarLocationMap lat={lat} lng={lng} title={title} address={address} />
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="absolute bottom-2 left-2 z-[1000] inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#1f2d25] shadow-md backdrop-blur transition hover:bg-white"
          >
            {t("details.enlarge")}
          </button>
        </div>
      ) : (
        <div className="mt-2.5 flex h-[140px] flex-col items-center justify-center gap-1.5 rounded-xl bg-[#f6faf7] text-center">
          <MapPin size={22} className="text-[#b0bbb5]" />
          <p className="text-sm font-semibold text-[#5a675f]">
            {t("details.locationUnknown")}
          </p>
        </div>
      )}

      <div className="mt-2.5">
        <YandexRouteButton
          lat={hasCoords ? lat : null}
          lng={hasCoords ? lng : null}
          address={address}
          companyAddress={companyAddress}
        />
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-[100001] flex flex-col bg-[#f4f7f5] p-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[1.2px] text-[#00863e]">
                {t("details.location")}
              </p>
              <p className="truncate text-sm font-extrabold text-[#1f2d25]">
                {title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label={t("details.closeMap")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1f2d25] shadow-md"
            >
              <X size={20} />
            </button>
          </div>
          <div className="relative flex-1 overflow-hidden rounded-2xl border border-[#e5e9e7] bg-[#eef2f0]">
            <CarLocationMap
              lat={lat}
              lng={lng}
              title={title}
              address={address}
              showZoomControls={false}
              scrollZoom
            />
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-[#5a675f]">
            <MapPin size={14} className="mt-0.5 shrink-0 text-[#00863e]" />
            <span>{address}</span>
          </p>
        </div>
      )}
    </section>
  );
}
