"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";

import YandexMap, {
  type YandexMapMarker,
} from "@/src/components/yandex/YandexMap";

interface CarLocationMapProps {
  lat: number;
  lng: number;
  title: string;
  address?: string;
  /** Zoom tugmalarini ko‘rsatish (fullscreen rejimda o‘chiriladi — pinch/scroll bilan yaqinlashtirish) */
  showZoomControls?: boolean;
  /** G‘ildirak/gesture orqali yaqinlashtirish */
  scrollZoom?: boolean;
}

function CarPin({
  title,
  address,
  open,
  onToggle,
  onClose,
}: {
  title: string;
  address?: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute left-0 top-0"
      style={{ transform: "translate(-50%, -46px)" }}
    >
      <div className="relative flex flex-col items-center">
        <button
          type="button"
          onClick={onToggle}
          aria-label={title}
          aria-expanded={open}
          className="relative flex h-12 w-10 items-start justify-center focus:outline-none"
        >
          <span
            style={{
              position: "absolute",
              top: 2,
              width: 40,
              height: 40,
              borderRadius: 9999,
              background: "rgba(0,134,62,0.20)",
            }}
          />
          <span
            style={{
              position: "relative",
              width: 30,
              height: 30,
              marginTop: 5,
              borderRadius: "9999px 9999px 9999px 4px",
              transform: "rotate(45deg)",
              background: "#00863e",
              border: "3px solid #ffffff",
              boxShadow: "0 6px 16px rgba(0,0,0,0.28)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                transform: "rotate(-45deg)",
                width: 10,
                height: 10,
                borderRadius: 9999,
                background: "#ffffff",
                display: "block",
              }}
            />
          </span>
        </button>

        {open && (
          <div className="absolute bottom-full left-1/2 z-20 mb-1 w-[210px] -translate-x-1/2">
            <div className="rounded-2xl border border-white/70 bg-white p-3 shadow-[0_14px_32px_rgba(16,37,26,0.24)]">
              <div className="flex items-start justify-between gap-2">
                <p className="m-0 text-sm font-extrabold text-[#1f2d25]">
                  {title}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Yopish"
                  className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8a9690] transition hover:bg-[#f3f5f4] hover:text-[#17211c]"
                >
                  <X size={13} />
                </button>
              </div>
              {address ? (
                <p className="mt-1 mb-0 text-xs leading-5 text-[#6d7a73]">
                  {address}
                </p>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Bitta mashina joylashuvini ko‘rsatuvchi Yandex xaritasi.
 * Faqat shu mashinaning koordinatasi ustida bitta marker chiqadi.
 */
export default function CarLocationMap({
  lat,
  lng,
  title,
  address,
  showZoomControls = true,
  scrollZoom = false,
}: CarLocationMapProps) {
  const [open, setOpen] = useState(false);

  const markers = useMemo<YandexMapMarker[]>(
    () => [
      {
        id: "car-location",
        coordinates: [lng, lat],
        zIndex: 10,
        content: (
          <CarPin
            title={title}
            address={address}
            open={open}
            onToggle={() => setOpen((value) => !value)}
            onClose={() => setOpen(false)}
          />
        ),
      },
    ],
    [lat, lng, title, address, open],
  );

  return (
    <YandexMap
      markers={markers}
      initialCenter={[lng, lat]}
      initialZoom={15}
      minZoom={5}
      maxZoom={19}
      interactive
      scrollZoom={scrollZoom}
      showZoomControls={showZoomControls}
      controlsClassName="right-2 bottom-2"
      onMapClick={() => setOpen(false)}
      className="h-full w-full"
    />
  );
}
