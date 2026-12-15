"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowRight } from "lucide-react";

import AddressAutocomplete, {
  placeTitle,
  type NominatimPlace,
} from "./AddressAutocomplete";
import type { CarMarkerItem } from "@/src/types";
import { brandLabel, formatPrice } from "@/src/lib/media";

type Coordinates = [number, number];

interface HomeMapContentProps {
  compact?: boolean;
  cars?: CarMarkerItem[];
}

const DEFAULT_CENTER: Coordinates = [41.2995, 69.2401];

function isEmbeddedBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Telegram|Instagram|FBAN|FBAV|OKApp|VKClient|Line\//i.test(ua);
}

function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

function geoErrorMessage(code: number) {
  if (code === 1) {
    if (isEmbeddedBrowser()) {
      return "Havola ilova ichida ochilgan — joylashuv bloklangan. Uni Chrome yoki Safari brauzerida oching.";
    }
    if (isIOSDevice()) {
      return "Joylashuv ruxsati bloklangan. Manzil satri yonidagi sozlamadan Location → Allow qiling (yoki iPhone Sozlamalar → Maxfiylik → Joylashuv xizmatlari → Safari).";
    }
    return "Joylashuv ruxsati berilmagan. Brauzer manzil satri yonidagi belgi orqali saytga joylashuv ruxsatini bering.";
  }
  if (code === 2) {
    return "Joylashuvni aniqlab bo‘lmadi. Telefonning joylashuv xizmati (GPS) yoqilganini tekshiring.";
  }
  return "Joylashuvni aniqlash vaqti tugadi. Qayta urinib ko‘ring.";
}

function compactPrice(value: number) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")} mln`;
  }
  if (value >= 1_000) return `${Math.round(value / 1000)} ming`;
  return String(value);
}

function priceIcon(label: string) {
  const width = Math.max(58, label.length * 7 + 26);
  return L.divIcon({
    className: "rentocar-price-marker",
    html: `
      <div style="
        display:inline-flex;
        align-items:center;
        justify-content:center;
        height:28px;
        padding:0 11px;
        border-radius:9999px;
        background:#00863e;
        color:#fff;
        font-size:12px;
        font-weight:800;
        line-height:1;
        white-space:nowrap;
        border:2px solid #fff;
        box-shadow:0 6px 16px rgba(0,0,0,0.22);
      ">${label}</div>
    `,
    iconSize: [width, 28],
    iconAnchor: [width / 2, 30],
    popupAnchor: [0, -30],
  });
}

function MapController({ center }: { center: Coordinates | null }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.flyTo(center, 15, { duration: 1.2 });
    }
  }, [center, map]);

  return null;
}

function FitCarsBounds({
  cars,
  disabled,
}: {
  cars: CarMarkerItem[];
  disabled: boolean;
}) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    if (disabled || fittedRef.current || cars.length === 0) return;
    fittedRef.current = true;
    const bounds = L.latLngBounds(
      cars.map((car) => [car.lat, car.lng] as Coordinates),
    );
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 12 });
  }, [cars, disabled, map]);

  return null;
}

export default function HomeMapContent({
  compact = false,
  cars = [],
}: HomeMapContentProps) {
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [search, setSearch] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<NominatimPlace | null>(
    null,
  );
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");

  const searchMarkerIcon = useMemo(
    () =>
      L.divIcon({
        className: "custom-rentocar-marker",
        html: `
          <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
            <span style="position:absolute;width:34px;height:34px;border-radius:9999px;background:rgba(0,134,62,0.22);"></span>
            <div style="position:relative;width:24px;height:24px;border-radius:9999px;background:#00863e;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.25);"></div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -18],
      }),
    [],
  );

  const carMarkers = useMemo(
    () =>
      cars.map((car) => ({
        car,
        icon: priceIcon(compactPrice(car.price)),
      })),
    [cars],
  );

  const handlePlaceSelect = (place: NominatimPlace) => {
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError("Manzil koordinatalarini aniqlab bo‘lmadi");
      return;
    }
    setError("");
    setSelectedPlace(place);
    setCenter([lat, lng]);
    setSearch(placeTitle(place));
  };

  const runGeolocation = () => {
    setLocationLoading(true);

    const requestPosition = (highAccuracy: boolean, timeout: number) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setSelectedPlace(null);
          setCenter([position.coords.latitude, position.coords.longitude]);
          setLocationLoading(false);
        },
        (geoError) => {
          if (highAccuracy && (geoError.code === 2 || geoError.code === 3)) {
            requestPosition(false, 10000);
            return;
          }
          setError(geoErrorMessage(geoError.code));
          setLocationLoading(false);
        },
        { enableHighAccuracy: highAccuracy, timeout, maximumAge: 60000 },
      );
    };

    requestPosition(true, 10000);
  };

  const handleMyLocation = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setError("");

    if (!navigator.geolocation) {
      setError("Brauzeringiz geolokatsiyani qo‘llab-quvvatlamaydi");
      return;
    }

    if (isEmbeddedBrowser()) {
      setError(geoErrorMessage(1));
      return;
    }

    // Agar brauzer Permissions API orqali holat "denied" ekanini ko'rsatsa,
    // foydalanuvchiga sozlamalardan yoqish kerakligini tushuntiramiz.
    if (navigator.permissions?.query) {
      try {
        const status = await navigator.permissions.query({
          name: "geolocation",
        });
        if (status.state === "denied") {
          setError(geoErrorMessage(1));
          return;
        }
      } catch {
        // Ba'zi brauzerlarda permissions.query xato berishi mumkin — getCurrentPosition davom etadi
      }
    }

    runGeolocation();
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={11}
        minZoom={5}
        maxZoom={19}
        zoomControl={false}
        scrollWheelZoom={!compact}
        doubleClickZoom
        touchZoom
        attributionControl={!compact}
        className="h-full w-full"
      >
        <TileLayer
          attribution=""
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController center={center} />
        <FitCarsBounds cars={cars} disabled={Boolean(center)} />

        {carMarkers.map(({ car, icon }) => (
          <Marker key={car.id} position={[car.lat, car.lng]} icon={icon}>
            {!compact && (
              <Popup minWidth={220} maxWidth={260}>
                <div className="w-[220px]">
                  <div className="relative h-[112px] w-full overflow-hidden rounded-lg bg-[#eef2f0]">
                    <Image
                      src={car.image}
                      alt={`${brandLabel(car.brand)} ${car.model}`}
                      fill
                      sizes="220px"
                      className="object-cover"
                    />
                  </div>

                  <p className="mt-2 mb-0 text-[13px] font-extrabold leading-tight text-[#17211c]">
                    {brandLabel(car.brand)} {car.model}
                    {car.year ? ` · ${car.year}` : ""}
                  </p>
                  <p className="mt-1 mb-0 line-clamp-2 text-[11px] leading-snug text-[#858e88]">
                    {car.address || "Manzil ko‘rsatilmagan"}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-extrabold text-[#00863e]">
                      {formatPrice(car.price)} so‘m
                      <span className="font-medium text-[#858e88]"> / kun</span>
                    </span>
                    <Link
                      href={`/cars/${car.id}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#eaf6ef] px-2.5 py-1 text-[11px] font-bold text-[#00863e] no-underline transition hover:bg-[#dff1e7]"
                    >
                      Batafsil
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </Popup>
            )}
          </Marker>
        ))}

        {center && (
          <Marker position={center} icon={searchMarkerIcon}>
            {!compact && (
              <Popup>
                {selectedPlace?.display_name || "Tanlangan joylashuv"}
              </Popup>
            )}
          </Marker>
        )}

        {!center && cars.length === 0 && (
          <Marker position={DEFAULT_CENTER} icon={searchMarkerIcon}>
            {!compact && <Popup>RentoCar — Toshkent</Popup>}
          </Marker>
        )}
      </MapContainer>

      {!compact && (
        <div className="absolute left-3 right-3 top-3 z-[1000] sm:left-5 sm:right-5 sm:top-5">
          <AddressAutocomplete
            value={search}
            onValueChange={setSearch}
            onSelect={handlePlaceSelect}
            onClear={() => {
              setSearch("");
              setSelectedPlace(null);
              setCenter(null);
            }}
            placeholder="Shahar, tuman yoki ko‘chani qidiring..."
          />
        </div>
      )}

      <button
        type="button"
        onClick={handleMyLocation}
        disabled={locationLoading}
        className={
          compact
            ? "absolute bottom-0.5 right-0.5 z-[1000] flex items-center gap-1 rounded-lg border border-gray-100 bg-white/95 p-0.5 px-1.5 text-[7px] font-semibold text-gray-800 shadow-md backdrop-blur-sm transition hover:bg-white disabled:opacity-60 sm:bottom-2.5 sm:right-2.5 sm:h-8 sm:px-3 sm:text-xs"
            : "absolute bottom-5 right-4 z-[1000] flex h-12 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-gray-800 shadow-lg transition hover:bg-gray-50 disabled:opacity-60 sm:bottom-6 sm:right-6"
        }
      >
        <span className={compact ? "text-[10px] text-[#00863e]" : "text-lg"}>
          ➤
        </span>
        {locationLoading ? "..." : "Menga yaqin"}
      </button>

      {error && (
        <div
          className={
            compact
              ? "absolute left-2 top-2 z-[1000] flex items-start gap-1.5 rounded-md bg-white/95 px-2 py-1 text-[10px] font-medium text-red-600 shadow"
              : "absolute bottom-20 left-3 right-3 z-[1000] flex items-start justify-between gap-3 rounded-lg bg-white px-4 py-3 text-sm text-red-600 shadow-lg sm:left-auto sm:right-6 sm:max-w-sm"
          }
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Xabarni yopish"
            className="shrink-0 text-xs font-bold text-gray-400 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}