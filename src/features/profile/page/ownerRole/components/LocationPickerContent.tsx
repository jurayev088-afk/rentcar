"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";

import AddressAutocomplete from "@/src/features/home/components/AddressAutocomplete";
import {
  reverseGeocodeYandex,
  type YandexPlace,
} from "@/src/lib/yandex-geocode";
import YandexMap, {
  type YandexMapHandle,
  type YandexMapMarker,
} from "@/src/components/yandex/YandexMap";

export type LocationValue = {
  lat: number;
  lng: number;
};

/** Yandex geokoder komponentlaridan viloyat/tuman nomlari */
export type ResolvedLocation = {
  displayName: string;
  region?: string;
  district?: string;
  city?: string;
};

export type LocationPickerProps = {
  value: LocationValue | null;
  onChange: (value: LocationValue) => void;
  address?: string;
  onAddressChange?: (address: string) => void;
  /** Manzil aniqlanganda viloyat/tuman nomlari ham qaytadi */
  onPlaceResolved?: (location: ResolvedLocation) => void;
  className?: string;
  heightClass?: string;
};

const DEFAULT_CENTER: LocationValue = { lat: 41.2995, lng: 69.2401 };

function coordinateKey(lat: number, lng: number) {
  return `${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function resolvedFromPlace(place: YandexPlace): ResolvedLocation {
  return {
    displayName: place.displayName,
    region: place.region,
    district: place.district,
    city: place.city,
  };
}

function PickerPin() {
  return (
    <div
      className="absolute left-0 top-0"
      style={{ transform: "translate(-50%, -46px)" }}
    >
      <div
        style={{
          position: "relative",
          width: 40,
          height: 48,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
        }}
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
        <div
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
        </div>
      </div>
    </div>
  );
}

export default function LocationPickerContent({
  value,
  onChange,
  address,
  onAddressChange,
  onPlaceResolved,
  className = "",
  heightClass = "h-[260px]",
}: LocationPickerProps) {
  const mapRef = useRef<YandexMapHandle | null>(null);
  const reverseSeqRef = useRef(0);
  const [search, setSearch] = useState(address ?? "");
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");

  useEffect(() => {
    setSearch(address ?? "");
  }, [address]);

  const [initialZoom] = useState(() => (value ? 15 : 11));
  const center: LocationValue = value ?? DEFAULT_CENTER;
  const lastFocusedKeyRef = useRef<string | null>(
    value ? coordinateKey(value.lat, value.lng) : null,
  );

  // Tashqaridan (masalan, tahrirlashda) kelgan koordinataga suramiz
  useEffect(() => {
    if (!value) return;
    const key = coordinateKey(value.lat, value.lng);
    if (lastFocusedKeyRef.current === key) return;
    lastFocusedKeyRef.current = key;
    mapRef.current?.focus([value.lng, value.lat], 15, 600);
  }, [value]);

  const pick = useCallback(
    (lat: number, lng: number, resolved?: ResolvedLocation) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      lastFocusedKeyRef.current = coordinateKey(lat, lng);
      onChange({ lat, lng });

      if (resolved) {
        reverseSeqRef.current += 1;
        setSearch(resolved.displayName);
        onAddressChange?.(resolved.displayName);
        onPlaceResolved?.(resolved);
        return;
      }

      const seq = ++reverseSeqRef.current;
      void reverseGeocodeYandex(lat, lng).then((place) => {
        if (!place || seq !== reverseSeqRef.current) return;
        const location = resolvedFromPlace(place);
        setSearch(location.displayName);
        onAddressChange?.(location.displayName);
        onPlaceResolved?.(location);
      });
    },
    [onChange, onAddressChange, onPlaceResolved],
  );

  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocateError("Brauzer joylashuvni qo‘llab-quvvatlamaydi");
      return;
    }
    setLocateError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        pick(lat, lng);
        mapRef.current?.focus([lng, lat], 16, 600);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocateError("Joylashuvga ruxsat berilmadi");
          return;
        }
        setLocateError("Joylashuvni aniqlab bo‘lmadi");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 8000 },
    );
  };

  const handlePlaceSelect = (place: YandexPlace) => {
    const lat = Number(place.lat);
    const lng = Number(place.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return;
    }
    pick(lat, lng, resolvedFromPlace(place));
    mapRef.current?.focus([lng, lat], 15, 600);
  };

  const markers = useMemo<YandexMapMarker[]>(() => {
    if (!value) return [];
    return [
      {
        id: "picker-marker",
        coordinates: [value.lng, value.lat],
        draggable: true,
        zIndex: 10,
        onDragEnd: (_id, coordinates) => {
          pick(coordinates[1], coordinates[0]);
        },
        content: <PickerPin />,
      },
    ];
  }, [value, pick]);

  return (
    <div className={`space-y-2 ${className}`}>
      <button
        type="button"
        onClick={locateMe}
        disabled={locating}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#b9dfc6] bg-[#eaf6ef] text-[14px] font-semibold text-[#00863e] transition enabled:active:scale-[0.99] disabled:opacity-60"
      >
        <LocateFixed className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`} />
        {locating ? "Joylashuv aniqlanmoqda..." : "Turgan joyimni belgilash"}
      </button>
      {locateError ? (
        <p className="m-0 text-[12px] font-medium text-red-600">{locateError}</p>
      ) : null}
      <div className="relative overflow-hidden rounded-xl border border-[#e6ebe8] bg-[#eef2f0] shadow-sm">
        <div
          className={`relative ${heightClass} w-full touch-none`}
          onTouchStart={(event) => event.stopPropagation()}
          onTouchMove={(event) => event.stopPropagation()}
        >
          <YandexMap
            ref={mapRef}
            markers={markers}
            initialCenter={[center.lng, center.lat]}
            initialZoom={initialZoom}
            minZoom={5}
            maxZoom={19}
            interactive
            scrollZoom
            showZoomControls
            controlsClassName="right-2 bottom-2"
            onMapClick={(coordinates) => {
              pick(coordinates[1], coordinates[0]);
            }}
          />

          <div className="pointer-events-none absolute inset-0 z-[500] ring-1 ring-inset ring-black/5" />

          <div className="absolute left-2 right-2 top-2 z-[900]">
            <AddressAutocomplete
              value={search}
              onValueChange={setSearch}
              onSelect={handlePlaceSelect}
              onClear={() => {
                setSearch("");
                onAddressChange?.("");
              }}
              placeholder="Manzilni qidiring yoki xaritadan nuqta tanlang..."
              inputClassName="!h-10 shadow-md"
            />
          </div>

          <span className="pointer-events-none absolute bottom-2 left-2 z-[900] rounded-md bg-white/95 px-2 py-1 text-[10px] font-semibold text-[#5b675f] shadow">
            Barmoq bilan suring yoki bosib belgilang
          </span>
        </div>
      </div>

      <p className="m-0 text-[11px] leading-snug text-[#7b867f]">
        {value
          ? `Tanlandi: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
          : "Mashina turgan joyni xaritada belgilang — xarita markeri shu nuqtada chiqadi."}
      </p>
    </div>
  );
}
