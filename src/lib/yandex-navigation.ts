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
    if (/^stir\b/i.test(text)) continue;
    if (/^[\d\s:.,-]+$/.test(text)) continue;
    if (/^(manzil ko.?rsatilmagan|noma.?lum|n\/a)$/i.test(text)) continue;
    if (text.length < 3) continue;
    return text;
  }
  return null;
}

function formatRoutePoint(point: LatLngPoint): string {
  return `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
}

/**
 * Yandex Maps marshrut havolasini yasaydi:
 * https://yandex.com/maps/?rtext=<from>~<to>&rtt=auto
 * Koordinatalar `lat,lng` tartibida va URL uchun to‘g‘ri encode qilinadi.
 */
export function buildYandexRouteUrl(params: {
  destination?: LatLngPoint | null;
  destinationAddress?: string | null;
  origin?: LatLngPoint | null;
}): string | null {
  const address = pickUsableAddress(params.destinationAddress);
  const destinationPart = params.destination
    ? formatRoutePoint(params.destination)
    : address;
  if (!destinationPart) return null;

  const originPart = params.origin ? formatRoutePoint(params.origin) : "";
  return `https://yandex.com/maps/?rtext=${encodeURIComponent(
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

/**
 * Mobil qurilmada Yandex Maps ilovasi bo‘lsa uni ochishga harakat qiladi,
 * ilova bo‘lmasa brauzerdagi havolaga qaytadi.
 * - Android: intent:// + browser_fallback_url
 * - iOS: universal link (o‘rnatilgan bo‘lsa ilova, aks holda brauzer)
 */
export function buildYandexLaunchUrl(
  webUrl: string,
  platform: MobilePlatform = detectPlatform(),
): string {
  if (platform !== "android") return webUrl;

  try {
    const parsed = new URL(webUrl);
    const fallback = encodeURIComponent(webUrl);
    return `intent://maps.yandex.com${parsed.pathname}${parsed.search}#Intent;scheme=yandexmaps;package=ru.yandex.yandexmaps;S.browser_fallback_url=${fallback};end`;
  } catch {
    return webUrl;
  }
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

/** Tayyor URL ni ochadi: desktop — yangi oyna, mobil — ilova/brauzer */
export function openYandexRouteUrl(
  webUrl: string,
  options?: { preOpenedWindow?: Window | null },
): void {
  if (typeof window === "undefined") return;

  const platform = detectPlatform();
  if (platform === "desktop") {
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

    const opened = window.open(webUrl, "_blank");
    if (opened) {
      try {
        opened.opener = null;
      } catch {
        // e’tiborsiz
      }
      return;
    }

    // Popup bloklangan bo‘lsa — shu oynada ochamiz
    window.location.assign(webUrl);
    return;
  }

  window.location.href = buildYandexLaunchUrl(webUrl, platform);
}
