"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { ArrowRight, LocateFixed, MapPin, Phone, Star, X } from "lucide-react";

import AddressAutocomplete, {
  placeTitle,
  type YandexPlace,
} from "./AddressAutocomplete";
import type { CarMarkerItem, CompanyMapMarker } from "@/src/types";
import { brandLabel, companyLogo, formatPrice } from "@/src/lib/media";
import {
  GeoError,
  getCurrentPositionSafe,
  isEmbeddedBrowser,
} from "@/src/lib/geolocation";
import { findNearestCompany, groupCarsByCompany } from "@/src/lib/map-companies";
import { pickUsableAddress } from "@/src/lib/yandex-navigation";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { startPhoneCall, telHref } from "@/src/lib/input-masks";
import { toNewUzbekLatin } from "@/src/i18n/toNewUzbekLatin";
import type { YandexLngLat } from "@/src/lib/yandex-maps";
import YandexMap, {
  type YandexMapHandle,
  type YandexMapMarker,
} from "@/src/components/yandex/YandexMap";

interface HomeMapContentProps {
  compact?: boolean;
  cars?: CarMarkerItem[];
}

const DEFAULT_CENTER: YandexLngLat = [69.2401, 41.2995];

function CompanyMarkerContent({
  company,
  selected,
  showPopup,
  onSelect,
  onClose,
}: {
  company: CompanyMapMarker;
  selected: boolean;
  showPopup: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const count = company.cars.length;
  const hasRating = company.ratingCount > 0 && company.ratingAvg > 0;
  const logo = companyLogo(company.logoUrl);

  return (
    <div
      className="absolute left-0 top-0"
      style={{ transform: "translate(-50%, -100%)" }}
    >
      <div className="relative flex flex-col items-center">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          aria-label={`${company.name}: ${count} ta avtomobil`}
          className="group relative flex flex-col items-center focus:outline-none"
        >
          <span
            className={`flex h-10 min-w-10 items-center justify-center rounded-full border-[3px] border-white px-2.5 text-sm font-extrabold leading-none text-white shadow-[0_8px_20px_rgba(0,0,0,0.28)] transition ${
              selected
                ? "scale-110 bg-[#006f35] ring-4 ring-[#00863e]/30"
                : "bg-[#00863e] ring-2 ring-[#00863e]/15 group-hover:scale-105"
            }`}
          >
            {count}
          </span>
          <span className="-mt-[5px] block h-3 w-3 rotate-45 border-b-[3px] border-r-[3px] border-white bg-[#00863e]" />
        </button>

        {showPopup && selected && (
          <div className="absolute bottom-full left-1/2 z-20 mb-1 w-[250px] -translate-x-1/2 sm:w-[272px]">
            <div className="overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_18px_40px_rgba(16,37,26,0.28)]">
              <div className="flex items-start gap-2.5 border-b border-[#eef2f0] p-3">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logo}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-xl object-contain bg-white ring-1 ring-[#e5e9e7]"
                  />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-sm font-extrabold text-[#00863e] ring-1 ring-[#e5e9e7]">
                    {Array.from(company.name)[0]?.toLocaleUpperCase() || "K"}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/kompaniyalar/${company?.id}`} className="m-0 hover:text-[#00863e] cursor-pointer truncate text-sm font-extrabold text-[#17211c]">
                    {company.name}
                  </Link>
                  {hasRating && (
                    <p className="mt-0.5 mb-0 flex items-center gap-1 text-[11px] font-semibold text-[#5a675f]">
                      <Star
                        size={11}
                        className="fill-[#f5b301] text-[#f5b301]"
                      />
                      {company.ratingAvg.toFixed(1)}
                      <span className="font-medium text-[#8a9690]">
                        ({company.ratingCount} baho)
                      </span>
                    </p>
                  )}
                  {telHref(company.phone) && (
                    <a
                      href={telHref(company.phone)}
                      onClick={(e) => startPhoneCall(e, company.phone)}
                      className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#00863e] no-underline hover:underline"
                    >
                      <Phone size={11} />
                      {company.phone}
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Yopish"
                  className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8a9690] transition hover:bg-[#f3f5f4] hover:text-[#17211c]"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="px-3 py-2.5">
                {pickUsableAddress(company.address) && (
                  <p className="m-0 flex items-start gap-1.5 text-[11px] leading-snug text-[#6d7a73]">
                    <MapPin
                      size={12}
                      className="mt-0.5 shrink-0 text-[#00863e]"
                    />
                    <span className="line-clamp-2">
                      {pickUsableAddress(company.address)}
                    </span>
                  </p>
                )}

                <p className="mt-2 mb-1.5 text-[10px] font-extrabold uppercase tracking-[1px] text-[#00863e]">
                  {count} ta avtomobil
                </p>

                <div className="max-h-[188px] space-y-1.5 overflow-y-auto pr-0.5">
                  {company.cars.map((car) => (
                    <div
                      key={car.id}
                      className="flex items-center gap-2 rounded-xl bg-[#f6faf7] p-1.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={car.image}
                        alt=""
                        className="h-10 w-12 shrink-0 rounded-lg bg-[#e8efeb] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-[12px] font-extrabold text-[#17211c]">
                          {brandLabel(car.brand)} {car.model}
                          {car.year ? ` · ${car.year}` : ""}
                        </p>
                        <p className="m-0 truncate text-[11px] font-bold text-[#00863e]">
                          {formatPrice(car.price)} so‘m{" "}
                          <span className="font-medium text-[#858e88]">
                            / kun
                          </span>
                        </p>
                      </div>
                      <Link
                        href={`/cars/${car.id}`}
                        className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#eaf6ef] px-2 py-1 text-[10px] font-bold text-[#00863e] no-underline transition hover:bg-[#dff1e7]"
                      >
                        Batafsil
                        <ArrowRight size={10} />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function UserMarkerContent({ showLabel }: { showLabel: boolean }) {
  const { locale } = useLocale();
  const here =
    locale === "uz" ? toNewUzbekLatin("Siz shu yerdasiz") : "Siz shu yerdasiz";
  return (
    <div
      className="absolute left-0 top-0"
      style={{ transform: "translate(-50%, -50%)" }}
    >
      <div className="relative flex flex-col items-center">
        <span className="relative flex h-5 w-5 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1a73e8]/30" />
          <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1a73e8] shadow-[0_2px_8px_rgba(26,115,232,0.45)]" />
        </span>
        {showLabel && (
          <span
            className="home-keep-white absolute top-full mt-1 w-max rounded-full border border-[#dfe5e1] bg-white px-2 py-0.5 text-[10px] font-extrabold shadow-md"
            style={{ color: "#10251a", background: "#ffffff" }}
          >
            {here}
          </span>
        )}
      </div>
    </div>
  );
}

export default function HomeMapContent({
  compact = false,
  cars = [],
}: HomeMapContentProps) {
  const { locale, t } = useLocale();
  const uz = (s: string) => (locale === "uz" ? toNewUzbekLatin(s) : s);
  const mapRef = useRef<YandexMapHandle | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<YandexPlace | null>(null);
  const [userLngLat, setUserLngLat] = useState<YandexLngLat | null>(null);
  const [nearestInfo, setNearestInfo] = useState<{
    name: string;
    distanceKm: number;
  } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsAllow, setNeedsAllow] = useState(false);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    setInApp(isEmbeddedBrowser());
  }, []);

  const companies = useMemo(() => groupCarsByCompany(cars), [cars]);

  const fitCoordinates = useMemo<YandexLngLat[]>(
    () => companies.map((company) => [company.lng, company.lat]),
    [companies],
  );

  const focusMap = useCallback(
    (
      coordinates: YandexLngLat,
      zoom: number,
      duration = 700,
      offsetY = 0,
    ) => {
      mapRef.current?.focus(coordinates, zoom, duration, offsetY);
    },
    [],
  );

  /**
   * Kompaniya popup’i (marker ustida, ~360px baland) xarita tepasidan chiqib
   * ketmasligi uchun markerni ekranning pastroq qismiga joylashtiramiz.
   */
  const companyPopupOffsetY = useCallback(() => {
    const height = mapRef.current?.getSize().height ?? 0;
    if (height <= 0) return 0;
    const desiredY = Math.max(height / 2, Math.min(height - 96, 480));
    return Math.max(0, desiredY - height / 2);
  }, []);

  const handlePlaceSelect = (place: YandexPlace) => {
    const lat = Number(place.lat);
    const lng = Number(place.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError("Manzil koordinatalarini aniqlab bo‘lmadi");
      return;
    }
    setError("");
    setSelectedPlace(place);
    setSelectedCompanyId(null);
    setNearestInfo(null);
    setSearch(placeTitle(place));
    focusMap([lng, lat], 15, 800);
  };

  const handleSelectCompany = (company: CompanyMapMarker) => {
    setSelectedCompanyId(company.id);
    const currentZoom = mapRef.current?.getZoom() ?? 12;
    focusMap(
      [company.lng, company.lat],
      Math.max(Math.round(currentZoom), 12),
      450,
      companyPopupOffsetY(),
    );
  };

  const handleMyLocation = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (locationLoading) return;

    setError("");
    setNeedsAllow(false);
    setLocationLoading(true);
    try {
      const point = await getCurrentPositionSafe();
      const lngLat: YandexLngLat = [point.lng, point.lat];
      setUserLngLat(lngLat);
      setNeedsAllow(false);
      setSelectedPlace(null);

      const nearest = findNearestCompany(companies, point);
      if (nearest) {
        setNearestInfo({
          name: nearest.company.name,
          distanceKm: nearest.distanceKm,
        });
        if (compact) {
          focusMap(lngLat, 13, 700);
        } else {
          setSelectedCompanyId(nearest.company.id);
          focusMap(
            [nearest.company.lng, nearest.company.lat],
            14,
            800,
            companyPopupOffsetY(),
          );
        }
      } else {
        setNearestInfo(null);
        setSelectedCompanyId(null);
        focusMap(lngLat, 14, 800);
      }
    } catch (err) {
      const denied = err instanceof GeoError && err.code === 1;
      setNeedsAllow(denied || inApp);
      if (!denied) {
        setError(
          err instanceof Error && err.message
            ? err.message
            : t("map.locFail"),
        );
      }
    } finally {
      setLocationLoading(false);
    }
  };

  const markers = useMemo<YandexMapMarker[]>(() => {
    const list: YandexMapMarker[] = [];

    for (const company of companies) {
      const selected = selectedCompanyId === company.id;
      list.push({
        id: `company:${company.id}`,
        coordinates: [company.lng, company.lat],
        zIndex: selected ? 20 : 10,
        content: (
          <CompanyMarkerContent
            company={company}
            selected={selected}
            showPopup={!compact}
            onSelect={() => handleSelectCompany(company)}
            onClose={() =>
              setSelectedCompanyId((current) =>
                current === company.id ? null : current,
              )
            }
          />
        ),
      });
    }

    if (!compact && selectedPlace) {
      list.push({
        id: "selected-place",
        coordinates: [selectedPlace.lng, selectedPlace.lat],
        zIndex: 5,
        content: (
          <div
            className="absolute left-0 top-0"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <div className="relative flex flex-col items-center">
              <span className="relative flex h-8 w-8 items-center justify-center">
                <span className="absolute h-8 w-8 rounded-full bg-[#00863e]/20" />
                <span className="relative h-4 w-4 rounded-full border-[3px] border-white bg-[#00863e] shadow-[0_4px_12px_rgba(0,0,0,0.25)]" />
              </span>
              <span className="absolute bottom-full mb-1.5 line-clamp-3 w-max max-w-[230px] rounded-xl bg-white px-3 py-2 text-center text-[11px] font-semibold leading-snug text-[#17211c] shadow-[0_10px_24px_rgba(16,37,26,0.22)]">
                {selectedPlace.displayName}
              </span>
            </div>
          </div>
        ),
      });
    }

    if (userLngLat) {
      list.push({
        id: "user-location",
        coordinates: userLngLat,
        zIndex: 30,
        content: <UserMarkerContent showLabel={!compact} />,
      });
    }

    return list;
    // handleSelectCompany faqat mapRef va state setterlarini ishlatadi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companies, selectedCompanyId, compact, selectedPlace, userLngLat]);

  const handleClearSearch = () => {
    setSearch("");
    setSelectedPlace(null);
    setSelectedCompanyId(null);
    setNearestInfo(null);
    if (fitCoordinates.length > 0) {
      mapRef.current?.fit(fitCoordinates, {
        padding: 36,
        maxZoom: 12,
        duration: 500,
      });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#eef2f0]">
      <YandexMap
        ref={mapRef}
        markers={markers}
        initialCenter={DEFAULT_CENTER}
        initialZoom={11}
        minZoom={5}
        maxZoom={19}
        interactive={!compact}
        scrollZoom={!compact}
        showZoomControls={!compact}
        showOpenMapsButton={false}
        controlsClassName="right-4 top-1/2 -translate-y-1/2 sm:right-6"
        fitCoordinates={fitCoordinates}
        fitDisabled={Boolean(selectedPlace || userLngLat)}
        fitPadding={36}
        fitMaxZoom={12}
        onMapClick={() => setSelectedCompanyId(null)}
      />

      {!compact && (
        <div className="absolute left-3 right-3 top-3 z-[1000] sm:left-5 sm:right-5 sm:top-5">
          <AddressAutocomplete
            value={search}
            onValueChange={setSearch}
            onSelect={handlePlaceSelect}
            onClear={handleClearSearch}
            placeholder={uz("Shahar, tuman yoki ko‘chani qidiring...")}
          />
        </div>
      )}

      {!compact && !userLngLat && (inApp || needsAllow) && (
        <div className="absolute left-3 right-3 top-[68px] z-[1001] flex items-center justify-between gap-2 rounded-xl border border-[#b9dfc6] bg-white px-3 py-2.5 shadow-lg sm:left-5 sm:right-5 sm:top-[84px]">
          <p className="m-0 min-w-0 flex-1 text-[12px] font-semibold leading-snug text-[#1f2d25] sm:text-sm">
            {needsAllow ? t("map.locDenied") : t("map.allowHint")}
          </p>
          <button
            type="button"
            onClick={handleMyLocation}
            disabled={locationLoading}
            className="shrink-0 rounded-lg bg-[#00863e] px-3 py-1.5 text-[12px] font-extrabold text-white disabled:opacity-60 sm:px-4 sm:text-sm"
          >
            {locationLoading ? "..." : t("map.allow")}
          </button>
        </div>
      )}

      {!compact && nearestInfo && (
        <div className="absolute left-3 top-[68px] z-[1000] inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#1f2d25] shadow-md backdrop-blur sm:left-5 sm:top-[84px]">
          <MapPin size={12} className="shrink-0 text-[#00863e]" />
          <span className="truncate">
            {uz("Eng yaqin")}: {nearestInfo.name} · {nearestInfo.distanceKm.toFixed(1)}{" "}
            km
          </span>
          <button
            type="button"
            onClick={() => setNearestInfo(null)}
            aria-label="Yopish"
            className="ml-0.5 shrink-0 text-[#8a9690] hover:text-[#17211c]"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleMyLocation}
        disabled={locationLoading}
        className={
          compact
            ? "home-keep-white absolute bottom-0.5 right-0.5 z-[1000] flex items-center gap-1 rounded-lg border border-[#e5e9e7] bg-white p-0.5 px-1.5 text-[7px] font-bold text-[#10251a] shadow-md backdrop-blur-sm transition hover:bg-[#f3f6f4] hover:text-[#10251a] disabled:opacity-60 sm:bottom-2.5 sm:right-2.5 sm:h-8 sm:px-3 sm:text-xs"
            : "home-keep-white absolute bottom-5 right-4 z-[1000] flex h-12 items-center gap-2 rounded-xl border border-[#e5e9e7] bg-white px-4 text-sm font-bold text-[#10251a] shadow-lg transition hover:bg-[#f3f6f4] hover:text-[#10251a] disabled:opacity-60 sm:bottom-6 sm:right-6"
        }
        style={{ color: "#10251a", background: "#ffffff" }}
      >
        {locationLoading ? (
          <span
            className={
              compact
                ? "h-2.5 w-2.5 animate-spin rounded-full border border-[#cfe3d7] border-t-[#00863e]"
                : "h-4 w-4 animate-spin rounded-full border-2 border-[#cfe3d7] border-t-[#00863e]"
            }
          />
        ) : (
          <LocateFixed
            className={compact ? "h-3 w-3 text-[#00863e]" : "h-5 w-5 text-[#00863e]"}
            strokeWidth={2.2}
          />
        )}
        {locationLoading ? "..." : t("map.nearMe")}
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
