export type LatLngPoint = {
  lat: number;
  lng: number;
};

export type MobilePlatform = "ios" | "android" | "desktop";

function toCoordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Noto‘g‘ri / bo‘sh / (0,0) koordinatalarni rad etadi */
export function normalizePoint(coords?: {
  lat?: unknown;
  lng?: unknown;
} | null): LatLngPoint | null {
  const lat = toCoordinate(coords?.lat);
  const lng = toCoordinate(coords?.lng);
  if (lat === null || lng === null) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

/**
 * Ishlatish mumkin bo‘lgan matnli manzilni tanlaydi.
 * "STIR: ..." kabi noto‘g‘ri (soliq raqami) qiymatlar va faqat raqamlarni filtrlaydi.
 */
export function pickUsableAddress(
  ...values: Array<string | null | undefined>
): string | null {
  for (const value of values) {
    if (!value) continue;
    const text = value.replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (/\bstir\b/i.test(text)) continue;
    if (/^[\d\s:.,-]+$/.test(text)) continue;
    if (/^(manzil ko.?rsatilmagan|noma.?lum|n\/a)$/i.test(text)) continue;
    if (text.length < 3) continue;
    return text;
  }
  return null;
}

function formatLngLat(point: LatLngPoint): string {
  return `${point.lng.toFixed(6)},${point.lat.toFixed(6)}`;
}

function placeQuery(params: {
  destination?: LatLngPoint | null;
  destinationAddress?: string | null;
}): string | null {
  const address = pickUsableAddress(params.destinationAddress);
  const point = params.destination;
  if (point) {
    const ll = formatLngLat(point);
    // `pt` + `whatshere` — saytda pin, ilovaga o‘tganda ham shu nuqta (marshrut emas).
    // `text` qo‘shilmaydi: ilova manzil qidiruvi bilan koordinatani yutib yuborishi mumkin.
    return [
      `ll=${ll}`,
      `z=16`,
      `l=map`,
      `pt=${ll},pm2rdm`,
      `whatshere[point]=${ll}`,
      `whatshere[zoom]=16`,
    ].join("&");
  }
  if (!address) return null;
  return `text=${encodeURIComponent(address)}&z=16&l=map`;
}

/** Brauzerda nuqtani xaritada ko‘rsatadi (marshrut emas). Ilova so‘roviga ham shu URL ketadi. */
export function buildYandexPlaceUrl(params: {
  destination?: LatLngPoint | null;
  destinationAddress?: string | null;
}): string | null {
  const query = placeQuery(params);
  if (!query) return null;
  return `https://yandex.ru/maps/?${query}`;
}

/**
 * Yandex Maps marshrut havolasini yasaydi:
 * https://yandex.ru/maps/?rtext=<from>~<to>&rtt=auto
 */
export function buildYandexRouteUrl(params: {
  destination?: LatLngPoint | null;
  destinationAddress?: string | null;
  origin?: LatLngPoint | null;
}): string | null {
  const address = pickUsableAddress(params.destinationAddress);
  const destinationPart = params.destination
    ? `${params.destination.lat.toFixed(6)},${params.destination.lng.toFixed(6)}`
    : address;
  if (!destinationPart) return null;

  const originPart = params.origin
    ? `${params.origin.lat.toFixed(6)},${params.origin.lng.toFixed(6)}`
    : "";
  return `https://yandex.ru/maps/?rtext=${encodeURIComponent(
    originPart,
  )}~${encodeURIComponent(destinationPart)}&rtt=auto`;
}

export function detectPlatform(): MobilePlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

/** Sayt orqali ochamiz — ilovasi yo‘qlarga ham ishlaydi. */
export function buildYandexLaunchUrl(webUrl: string): string {
  return webUrl;
}

/**
 * Desktopda popup blokeri GPS kutish paytida oynani bloklamasligi uchun
 * click ichida bo‘sh oyna ochib qo‘yish mumkin. Mobil qurilmada ochilmaydi.
 */
export function preOpenRouteWindow(): Window | null {
  if (typeof window === "undefined") return null;
  if (detectPlatform() !== "desktop") return null;
  try {
    const win = window.open("about:blank", "_blank");
    if (win) {
      try {
        win.document.title = "Yandex Maps";
      } catch {
        // cross-origin bo‘lsa e’tiborsiz
      }
    }
    return win;
  } catch {
    return null;
  }
}

export function closePreOpenedWindow(win?: Window | null): void {
  if (!win) return;
  try {
    if (!win.closed) win.close();
  } catch {
    // e’tiborsiz
  }
}

/** Tayyor URL ni ochadi: avval Yandex sayti. Ilova so‘ralganda shu URL ketadi. */
export function openYandexRouteUrl(
  webUrl: string,
  options?: { preOpenedWindow?: Window | null },
): void {
  if (typeof window === "undefined") return;

  const preOpened = options?.preOpenedWindow;
  if (preOpened && !preOpened.closed) {
    try {
      preOpened.opener = null;
    } catch {
      // e’tiborsiz
    }
    preOpened.location.href = webUrl;
    return;
  }

  const opened = window.open(webUrl, "_blank", "noopener,noreferrer");
  if (opened) {
    try {
      opened.opener = null;
    } catch {
      // e’tiborsiz
    }
    return;
  }

  window.location.assign(webUrl);
}

/** Manzilni Yandex Maps saytida nuqta sifatida ochadi. */
export function openYandexPlace(params: {
  destination?: LatLngPoint | null;
  destinationAddress?: string | null;
  preOpenedWindow?: Window | null;
}): boolean {
  const webUrl = buildYandexPlaceUrl(params);
  if (!webUrl) return false;
  openYandexRouteUrl(webUrl, { preOpenedWindow: params.preOpenedWindow });
  return true;
}
