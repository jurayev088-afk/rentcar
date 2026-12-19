"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Minus, Plus } from "lucide-react";
import type { BehaviorType, YMap, YMapMarker } from "@yandex/ymaps3-types";

import {
  computeFitLocation,
  loadYandexMaps,
  shiftCenterByOffset,
  YandexMapsError,
  type YandexLngLat,
  type YandexMapsApi,
} from "@/src/lib/yandex-maps";

export type YandexMapMarker = {
  id: string;
  /** [lng, lat] */
  coordinates: YandexLngLat;
  /** Marker ichida render qilinadigan React kontent (0×0 nuqtadan absolute joylashadi) */
  content: ReactNode;
  draggable?: boolean;
  zIndex?: number;
  onClick?: (id: string) => void;
  onDragEnd?: (id: string, coordinates: YandexLngLat) => void;
};

export type YandexMapHandle = {
  /**
   * Xaritani berilgan nuqtaga suradi (zoom berilmasa mavjud zoom saqlanadi).
   * `offsetY` — nuqtani ekranda shu qadar piksel pastga joylashtiradi (popup uchun joy).
   */
  focus: (
    coordinates: YandexLngLat,
    zoom?: number,
    duration?: number,
    offsetY?: number,
  ) => void;
  fit: (
    coordinates: YandexLngLat[],
    options?: { padding?: number; maxZoom?: number; duration?: number },
  ) => void;
  getZoom: () => number;
  getSize: () => { width: number; height: number };
};

export type YandexMapProps = {
  markers: YandexMapMarker[];
  /** Faqat birinchi mountda ishlatiladi — keyingi o‘zgarishlar xaritani qayta yaratmaydi */
  initialCenter?: YandexLngLat;
  initialZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  interactive?: boolean;
  scrollZoom?: boolean;
  showZoomControls?: boolean;
  /**
   * Yandex’ning ichki "В карты" (Yandex Maps’da ochish) tugmasini ko‘rsatish.
   * Standart holatda yashirin — faqat to‘liq xarita sahifasida (/xarita) yoqiladi.
   */
  showOpenMapsButton?: boolean;
  /** Zoom tugmalari joylashuvi uchun Tailwind klasslari */
  controlsClassName?: string;
  /** Xarita tayyor bo‘lgach bir marta shu nuqtalarga sig‘diradi */
  fitCoordinates?: YandexLngLat[];
  fitDisabled?: boolean;
  fitPadding?: number;
  fitMaxZoom?: number;
  onMapClick?: (coordinates: YandexLngLat) => void;
  className?: string;
};

const DEFAULT_CENTER: YandexLngLat = [69.2401, 41.2995];
const DEFAULT_ZOOM = 11;

type MarkerEntry = {
  id: string;
  element: HTMLElement;
  marker: YMapMarker;
  coordinates: YandexLngLat;
  draggable: boolean;
  zIndex: number;
  onClick?: (id: string) => void;
  onDragEnd?: (id: string, coordinates: YandexLngLat) => void;
};

type PortalEntry = {
  id: string;
  element: HTMLElement;
};

const YandexMap = forwardRef<YandexMapHandle, YandexMapProps>(
  function YandexMap(
    {
      markers,
      initialCenter = DEFAULT_CENTER,
      initialZoom = DEFAULT_ZOOM,
      minZoom = 5,
      maxZoom = 19,
      interactive = true,
      scrollZoom = true,
      showZoomControls = true,
      showOpenMapsButton = false,
      controlsClassName = "right-3 bottom-3",
      fitCoordinates,
      fitDisabled = false,
      fitPadding = 36,
      fitMaxZoom = 12,
      onMapClick,
      className = "",
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<YMap | null>(null);
    const ymapsRef = useRef<YandexMapsApi | null>(null);
    const markerEntriesRef = useRef<Map<string, MarkerEntry>>(new Map());
    const fittedRef = useRef(false);

    const callbacksRef = useRef({ onMapClick });
    callbacksRef.current = { onMapClick };

    // Xarita faqat birinchi mountdagi sozlamalar bilan yaratiladi
    const initialRef = useRef({
      center: initialCenter,
      zoom: initialZoom,
      minZoom,
      maxZoom,
      interactive,
      scrollZoom,
    });

    const [attempt, setAttempt] = useState(0);
    const [status, setStatus] = useState<"loading" | "ready" | "error">(
      "loading",
    );
    const [errorMessage, setErrorMessage] = useState("");
    const [zoom, setZoom] = useState(initialZoom);
    const [portalEntries, setPortalEntries] = useState<PortalEntry[]>([]);

    // 1. Xarita instance yaratish / yo‘q qilish
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let cancelled = false;
      let map: YMap | null = null;
      const entries = markerEntriesRef.current;

      entries.clear();
      fittedRef.current = false;
      setPortalEntries([]);
      setStatus("loading");
      setErrorMessage("");

      const init = async () => {
        try {
          const ymaps3 = await loadYandexMaps();
          if (cancelled) return;

          const initProps = initialRef.current;
          const behaviors: BehaviorType[] = initProps.interactive
            ? [
                "drag",
                "pinchZoom",
                "dblClick",
                "magnifier",
                ...(initProps.scrollZoom
                  ? (["scrollZoom"] as BehaviorType[])
                  : []),
              ]
            : [];

          map = new ymaps3.YMap(container, {
            location: {
              center: initProps.center,
              zoom: initProps.zoom,
            },
            zoomRange: { min: initProps.minZoom, max: initProps.maxZoom },
            behaviors,
            theme: "light",
          });

          map.addChild(new ymaps3.YMapDefaultSchemeLayer({}));
          map.addChild(new ymaps3.YMapDefaultFeaturesLayer({}));

          const listener = new ymaps3.YMapListener({
            layer: "any",
            onClick: (object, event) => {
              // Marker ustiga bosilganda xarita clickini e’tiborsiz qoldiramiz
              if (object) return;
              const coords = event.coordinates;
              callbacksRef.current.onMapClick?.([coords[0], coords[1]]);
            },
          });
          map.addChild(listener);

          mapRef.current = map;
          ymapsRef.current = ymaps3;
          setZoom(map.zoom);
          setStatus("ready");
        } catch (error) {
          if (cancelled) return;
          setStatus("error");
          setErrorMessage(
            error instanceof YandexMapsError
              ? error.message
              : "Xaritani yuklab bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.",
          );
        }
      };

      void init();

      return () => {
        cancelled = true;
        const activeMap = map ?? mapRef.current;
        mapRef.current = null;
        ymapsRef.current = null;
        entries.clear();
        if (activeMap) {
          try {
            activeMap.destroy();
          } catch {
            // allaqachon yo‘q qilingan bo‘lishi mumkin
          }
        }
      };
    }, [attempt]);

    // 2. Markerlarni sinxronlash (xarita qayta yaratilmaydi, faqat farqlar qo‘llanadi)
    useEffect(() => {
      if (status !== "ready") return;
      const map = mapRef.current;
      const ymaps3 = ymapsRef.current;
      if (!map || !ymaps3) return;

      const entries = markerEntriesRef.current;
      let changed = false;

      const nextIds = new Set(markers.map((marker) => marker.id));
      for (const [id, entry] of entries) {
        if (nextIds.has(id)) continue;
        try {
          map.removeChild(entry.marker);
        } catch {
          // e’tiborsiz
        }
        entry.element.remove();
        entries.delete(id);
        changed = true;
      }

      for (const item of markers) {
        const nextCoords: YandexLngLat = [
          item.coordinates[0],
          item.coordinates[1],
        ];
        const draggable = Boolean(item.draggable);
        const zIndex = item.zIndex ?? 0;
        const existing = entries.get(item.id);

        if (existing) {
          if (
            existing.coordinates[0] !== nextCoords[0] ||
            existing.coordinates[1] !== nextCoords[1]
          ) {
            existing.coordinates = nextCoords;
            existing.marker.update({ coordinates: nextCoords });
          }
          if (existing.draggable !== draggable) {
            existing.draggable = draggable;
            existing.marker.update({ draggable });
          }
          if (existing.zIndex !== zIndex) {
            existing.zIndex = zIndex;
            existing.marker.update({ zIndex });
          }
          existing.onClick = item.onClick;
          existing.onDragEnd = item.onDragEnd;
          continue;
        }

        if (!Number.isFinite(nextCoords[0]) || !Number.isFinite(nextCoords[1])) {
          continue;
        }

        const element = document.createElement("div");
        element.className = "rentocar-ym-marker";
        element.style.position = "absolute";
        element.style.left = "0";
        element.style.top = "0";
        element.style.width = "0";
        element.style.height = "0";

        const entry: MarkerEntry = {
          id: item.id,
          element,
          marker: null as unknown as YMapMarker,
          coordinates: nextCoords,
          draggable,
          zIndex,
          onClick: item.onClick,
          onDragEnd: item.onDragEnd,
        };

        const marker = new ymaps3.YMapMarker(
          {
            coordinates: nextCoords,
            draggable,
            zIndex,
            onClick: (_event, mapEvent) => {
              mapEvent.stopPropagation();
              entry.onClick?.(entry.id);
            },
            onDragEnd: (next) => {
              const coords: YandexLngLat = [next[0], next[1]];
              entry.coordinates = coords;
              entry.onDragEnd?.(entry.id, coords);
            },
          },
          element,
        );
        entry.marker = marker;

        try {
          map.addChild(marker);
          entries.set(item.id, entry);
          changed = true;
        } catch {
          element.remove();
        }
      }

      if (changed) {
        setPortalEntries(
          Array.from(entries.values()).map((entry) => ({
            id: entry.id,
            element: entry.element,
          })),
        );
      }
    }, [markers, status]);

    // 3. Birinchi marta kompaniya nuqtalariga sig‘dirish
    useEffect(() => {
      if (status !== "ready" || fitDisabled || fittedRef.current) return;
      const map = mapRef.current;
      const container = containerRef.current;
      const points = fitCoordinates ?? [];
      if (!map || !container || points.length === 0) return;

      const result = computeFitLocation(
        points,
        { width: container.clientWidth, height: container.clientHeight },
        { padding: fitPadding, maxZoom: fitMaxZoom },
      );
      if (!result) return;

      fittedRef.current = true;
      map.setLocation({ center: result.center, zoom: result.zoom });
      setZoom(result.zoom);
    }, [status, fitDisabled, fitCoordinates, fitPadding, fitMaxZoom]);

    useImperativeHandle(
      ref,
      () => ({
        focus(coordinates, targetZoom, duration = 600, offsetY = 0) {
          const map = mapRef.current;
          if (!map) return;
          const nextZoom =
            targetZoom === undefined ? map.zoom : targetZoom;
          const center = offsetY
            ? shiftCenterByOffset(coordinates, nextZoom, offsetY)
            : coordinates;
          map.setLocation({
            center,
            zoom: nextZoom,
            duration,
          });
          setZoom(nextZoom);
        },
        fit(coordinates, options) {
          const map = mapRef.current;
          const container = containerRef.current;
          if (!map || !container) return;
          const result = computeFitLocation(
            coordinates,
            { width: container.clientWidth, height: container.clientHeight },
            {
              padding: options?.padding ?? fitPadding,
              maxZoom: options?.maxZoom ?? fitMaxZoom,
            },
          );
          if (!result) return;
          map.setLocation({
            center: result.center,
            zoom: result.zoom,
            duration: options?.duration ?? 400,
          });
          setZoom(result.zoom);
        },
        getZoom() {
          return mapRef.current?.zoom ?? initialRef.current.zoom;
        },
        getSize() {
          const container = containerRef.current;
          return {
            width: container?.clientWidth ?? 0,
            height: container?.clientHeight ?? 0,
          };
        },
      }),
      [fitPadding, fitMaxZoom],
    );

    const changeZoom = (delta: number) => {
      const map = mapRef.current;
      if (!map) return;
      const limits = initialRef.current;
      const next = Math.max(
        limits.minZoom,
        Math.min(limits.maxZoom, Math.round(map.zoom) + delta),
      );
      map.setLocation({ zoom: next, duration: 200 });
      setZoom(next);
    };

    const markerMap = useMemo(
      () => new Map(markers.map((marker) => [marker.id, marker])),
      [markers],
    );

    return (
      <div
        className={`relative h-full w-full overflow-hidden ${
          showOpenMapsButton ? "" : "rentocar-ym-hide-open-button"
        } ${className}`}
        onTouchStart={
          interactive
            ? (event) => event.stopPropagation()
            : undefined
        }
        onTouchMove={
          interactive
            ? (event) => event.stopPropagation()
            : undefined
        }
      >
        <div
          ref={containerRef}
          className={`relative z-0 h-full w-full ${
            interactive ? "" : "pointer-events-none"
          }`}
          style={interactive ? { touchAction: "none" } : undefined}
        />

        {portalEntries.map(({ id, element }) => {
          const item = markerMap.get(id);
          return item ? createPortal(item.content, element, id) : null;
        })}

        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#eef2f0]/80">
            <div className="flex flex-col items-center gap-2 text-xs font-medium text-[#5a675f]">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#cfe3d7] border-t-[#00863e]" />
              Xarita yuklanmoqda...
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f6faf7] p-4">
            <div className="max-w-sm text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#fdeceb] text-base font-extrabold text-[#d9362b]">
                !
              </div>
              <p className="m-0 text-sm font-extrabold text-[#1f2d25]">
                Xarita yuklanmadi
              </p>
              <p className="mt-1 text-xs leading-5 text-[#6d7a73]">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={(event) => {
                  // Compact xarita Link ichida bo‘lishi mumkin — navigatsiyani to‘xtatamiz
                  event.preventDefault();
                  event.stopPropagation();
                  setAttempt((value) => value + 1);
                }}
                className="mt-3 inline-flex h-9 items-center justify-center rounded-full bg-[#00863e] px-4 text-xs font-bold text-white transition hover:bg-[#006f35]"
              >
                Qayta urinish
              </button>
            </div>
          </div>
        )}

        {interactive && showZoomControls && status === "ready" && (
          <div
            className={`absolute z-[15] flex flex-col overflow-hidden rounded-xl border border-[#e2e8e4] bg-white shadow-md ${controlsClassName}`}
          >
            <button
              type="button"
              aria-label="Yaqinlashtirish"
              onClick={() => changeZoom(1)}
              disabled={zoom >= maxZoom}
              className="flex h-9 w-9 items-center justify-center text-[#1f2d25] transition hover:bg-[#f3faf6] hover:text-[#00863e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
            <span className="h-px bg-[#e8ecea]" />
            <button
              type="button"
              aria-label="Uzoqlashtirish"
              onClick={() => changeZoom(-1)}
              disabled={zoom <= minZoom}
              className="flex h-9 w-9 items-center justify-center text-[#1f2d25] transition hover:bg-[#f3faf6] hover:text-[#00863e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={16} />
            </button>
          </div>
        )}
      </div>
    );
  },
);

export default YandexMap;
