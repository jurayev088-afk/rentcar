"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import AddressAutocomplete, {
  type NominatimPlace,
} from "@/src/features/home/components/AddressAutocomplete";

export type LocationValue = {
  lat: number;
  lng: number;
};

/** Nominatim `address` maydonidan viloyat/tuman nomlari */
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

function validCoord(value: unknown, limit: number): number | null {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
}

function readAddress(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = (value as { address?: unknown }).address;
  if (!raw || typeof raw !== "object") return undefined;

  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof item === "string" && item.trim()) result[key] = item;
  }
  return result;
}

function toResolvedLocation(
  displayName: string,
  address?: Record<string, string>,
): ResolvedLocation {
  return {
    displayName,
    region: address?.state || address?.region || address?.province,
    district:
      address?.city_district ||
      address?.district ||
      address?.suburb ||
      address?.county ||
      address?.town ||
      address?.municipality ||
      address?.village,
    city:
      address?.city ||
      address?.town ||
      address?.village ||
      address?.municipality ||
      address?.county,
  };
}

async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ResolvedLocation | null> {
  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(lat),
      lon: String(lng),
      zoom: "18",
      addressdetails: "1",
      "accept-language": "uz,ru,en",
    });
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params}`,
      { headers: { Accept: "application/json" } },
    );
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (
      data &&
      typeof data === "object" &&
      "display_name" in data &&
      typeof (data as { display_name: unknown }).display_name === "string"
    ) {
      return toResolvedLocation(
        (data as { display_name: string }).display_name,
        readAddress(data),
      );
    }
    return null;
  } catch {
    return null;
  }
}

function Recenter({ value }: { value: LocationValue | null }) {
  const map = useMap();

  useEffect(() => {
    if (!value) return;
    map.flyTo([value.lat, value.lng], Math.max(map.getZoom(), 15), {
      duration: 0.8,
    });
  }, [map, value]);

  return null;
}

function MapClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (event) => onPick(event.latlng.lat, event.latlng.lng),
  });

  return null;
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
  const [search, setSearch] = useState(address ?? "");

  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: "rentocar-location-picker-marker",
        html: `
          <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
            <span style="position:absolute;width:34px;height:34px;border-radius:9999px;background:rgba(0,134,62,0.22);"></span>
            <div style="position:relative;width:24px;height:24px;border-radius:9999px;background:#00863e;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.25);"></div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      }),
    [],
  );

  const pick = useCallback(
    (lat: number, lng: number, resolved?: ResolvedLocation) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      onChange({ lat, lng });
      if (resolved) {
        setSearch(resolved.displayName);
        onAddressChange?.(resolved.displayName);
        onPlaceResolved?.(resolved);
        return;
      }
      void reverseGeocode(lat, lng).then((location) => {
        if (!location) return;
        setSearch(location.displayName);
        onAddressChange?.(location.displayName);
        onPlaceResolved?.(location);
      });
    },
    [onChange, onAddressChange, onPlaceResolved],
  );

  const handlePlaceSelect = (place: NominatimPlace) => {
    const lat = validCoord(place.lat, 90);
    const lng = validCoord(place.lon, 180);
    if (lat === null || lng === null) return;
    pick(lat, lng, toResolvedLocation(place.display_name, place.address));
  };

  const center: LocationValue = value ?? DEFAULT_CENTER;

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="relative overflow-hidden rounded-xl border border-[#e6ebe8] bg-[#eef2f0] shadow-sm">
        <div className={`relative ${heightClass} w-full`}>
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={value ? 15 : 11}
            minZoom={5}
            maxZoom={19}
            zoomControl
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <TileLayer
              attribution=""
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <Recenter value={value} />
            <MapClickHandler onPick={(lat, lng) => pick(lat, lng)} />

            {value && (
              <Marker
                position={[value.lat, value.lng]}
                icon={markerIcon}
                draggable
                eventHandlers={{
                  dragend: (event: L.DragEndEvent) => {
                    const point = event.target.getLatLng();
                    pick(point.lat, point.lng);
                  },
                }}
              />
            )}
          </MapContainer>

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
            Xaritani bosib joylashuvni belgilang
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
