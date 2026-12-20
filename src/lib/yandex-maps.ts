export type YandexMapsApi = typeof import("@yandex/ymaps3-types");

/** Yandex Maps koordinatasi: [uzunlik, kenglik] */
export type YandexLngLat = [lng: number, lat: number];

export type YandexMapsErrorCode = "missing-key" | "load-failed" | "timeout";

export class YandexMapsError extends Error {
  readonly code: YandexMapsErrorCode;

  constructor(code: YandexMapsErrorCode, message: string) {
    super(message);
    this.name = "YandexMapsError";
    this.code = code;
  }
}

const SCRIPT_ID = "rentocar-yandex-maps-v3-uz";
const LOAD_TIMEOUT_MS = 20_000;
const LOADER_URL = "https://api-maps.yandex.ru/v3/";

/** API kalit faqat muhit o‘zgaruvchisidan olinadi */
export function getYandexMapsApiKey(): string {
  return process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY?.trim() ?? "";
}

let loadPromise: Promise<YandexMapsApi> | null = null;

/**
 * Yandex Maps JS API 3.0 skriptini faqat bir marta yuklaydi.
 * Xato bo‘lsa skript olib tashlanadi va keyingi chaqiriqda qayta urinish mumkin.
 */
export function loadYandexMaps(): Promise<YandexMapsApi> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(
      new YandexMapsError(
        "load-failed",
        "Yandex xaritasi faqat brauzerda yuklanadi.",
      ),
    );
  }

  if (window.ymaps3?.ready) {
    return Promise.resolve(window.ymaps3);
  }

  if (loadPromise) return loadPromise;

  const apiKey = getYandexMapsApiKey();
  if (!apiKey) {
    return Promise.reject(
      new YandexMapsError(
        "missing-key",
        "Yandex Maps API kaliti sozlanmagan. NEXT_PUBLIC_YANDEX_MAPS_API_KEY muhit o‘zgaruvchisini qo‘shing.",
      ),
    );
  }

  loadPromise = new Promise<YandexMapsApi>((resolve, reject) => {
    let settled = false;
    let timer = 0;
    let script: HTMLScriptElement | null = null;

    const fail = (error: YandexMapsError) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (script) {
        script.removeEventListener("load", handleLoad);
        script.removeEventListener("error", handleError);
        script.remove();
      }
      loadPromise = null;
      reject(error);
    };

    const handleError = () => {
      fail(
        new YandexMapsError(
          "load-failed",
          "Yandex xarita skriptini yuklab bo‘lmadi. Internet aloqasi va API kalitini tekshiring.",
        ),
      );
    };

    const handleLoad = () => {
      const api = window.ymaps3;
      const ready = api?.ready;
      if (!api || !ready) {
        fail(
          new YandexMapsError(
            "load-failed",
            "Yandex xaritasi skripti noto‘g‘ri yuklandi. Qayta urinib ko‘ring.",
          ),
        );
        return;
      }

      ready
        .then(() => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          script?.removeEventListener("load", handleLoad);
          script?.removeEventListener("error", handleError);
          try {
            api.getDefaultConfig().setApikeys({
              search: apiKey,
              suggest: apiKey,
            });
          } catch {
            // Ixtiyoriy: ba’zi versiyalarda config mavjud bo‘lmasligi mumkin
          }
          resolve(api);
        })
        .catch(() => {
          fail(
            new YandexMapsError(
              "load-failed",
              "Yandex xaritasi ishga tushmadi. API kaliti va internet aloqasini tekshiring.",
            ),
          );
        });
    };

    const existing = document.getElementById(SCRIPT_ID);
    if (existing instanceof HTMLScriptElement) {
      if (existing.dataset.failed === "true") {
        existing.remove();
      } else {
        script = existing;
      }
    }

    if (script) {
      script.addEventListener("load", handleLoad);
      script.addEventListener("error", handleError);
      if (window.ymaps3?.ready) {
        handleLoad();
        return;
      }
    } else {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.dataset.failed = "false";
      script.src = `${LOADER_URL}?apikey=${encodeURIComponent(apiKey)}&lang=uz_UZ`;
      script.addEventListener("load", handleLoad);
      script.addEventListener("error", handleError);
      document.head.appendChild(script);
    }

    timer = window.setTimeout(() => {
      if (script) script.dataset.failed = "true";
      fail(
        new YandexMapsError(
          "timeout",
          "Yandex xaritasi yuklanishi juda uzoq davom etdi. Qayta urinib ko‘ring.",
        ),
      );
    }, LOAD_TIMEOUT_MS);
  });

  return loadPromise;
}

const WORLD_SIZE = 256;

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

const MAX_MERCATOR_LAT = 85.05112878;

function latToMercatorY(lat: number) {
  const clamped = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
  const rad = toRadians(clamped);
  return (
    (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2
  );
}

function mercatorYToLat(y: number) {
  const clamped = Math.max(0, Math.min(1, y));
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * clamped))) * 180) / Math.PI;
}

/**
 * Markazni ekran piksellarida siljitadi (masalan, markerni xarita pastroq qismiga
 * joylashtirib, ustidagi popup tepaga chiqib ketmasligi uchun).
 * `offsetY > 0` — markerni ekranda pastga suradi (markaz shimolga suriladi).
 */
export function shiftCenterByOffset(
  center: YandexLngLat,
  zoom: number,
  offsetY: number,
): YandexLngLat {
  if (!offsetY) return center;
  const worldSize = WORLD_SIZE * 2 ** zoom;
  const normalizedY = latToMercatorY(center[1]);
  const nextY = normalizedY - offsetY / worldSize;
  return [center[0], mercatorYToLat(nextY)];
}

/**
 * Berilgan nuqtalarni xarita o‘lchamiga sig‘adigan markaz va zoom ga hisoblaydi.
 * LngLat tartibi: [lng, lat].
 */
export function computeFitLocation(
  points: ReadonlyArray<YandexLngLat>,
  viewport: { width: number; height: number },
  options?: { padding?: number; maxZoom?: number; minZoom?: number },
): { center: YandexLngLat; zoom: number } | null {
  const valid = points.filter(
    ([lng, lat]) =>
      Number.isFinite(lng) &&
      Number.isFinite(lat) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180,
  );
  if (valid.length === 0) return null;

  const padding = options?.padding ?? 36;
  const maxZoom = options?.maxZoom ?? 12;
  const minZoom = options?.minZoom ?? 3;

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of valid) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  if (minLng === maxLng && minLat === maxLat) {
    return { center: [minLng, minLat], zoom: maxZoom };
  }

  const mercatorX = (lng: number) => ((lng + 180) / 360) * WORLD_SIZE;
  const mercatorY = (lat: number) => latToMercatorY(lat) * WORLD_SIZE;

  const minX = mercatorX(minLng);
  const maxX = mercatorX(maxLng);
  const minY = Math.min(mercatorY(minLat), mercatorY(maxLat));
  const maxY = Math.max(mercatorY(minLat), mercatorY(maxLat));

  const availableWidth = Math.max(1, viewport.width - padding * 2);
  const availableHeight = Math.max(1, viewport.height - padding * 2);
  const spanX = Math.max(maxX - minX, 1e-9);
  const spanY = Math.max(maxY - minY, 1e-9);

  const rawZoom = Math.log2(
    Math.min(availableWidth / spanX, availableHeight / spanY),
  );
  const zoom = Math.max(minZoom, Math.min(maxZoom, Math.floor(rawZoom)));

  const centerLng = (minLng + maxLng) / 2;
  const centerYNormalized = (minY + maxY) / 2 / WORLD_SIZE;
  const centerLat = mercatorYToLat(centerYNormalized);

  return { center: [centerLng, centerLat], zoom };
}
