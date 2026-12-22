export type GeoErrorCode = 0 | 1 | 2 | 3;

export class GeoError extends Error {
  readonly code: GeoErrorCode;

  constructor(code: GeoErrorCode, message: string) {
    super(message);
    this.name = "GeoError";
    this.code = code;
  }
}

type TelegramLocation = {
  latitude: number;
  longitude: number;
};

type TelegramLocationManager = {
  isInited: boolean;
  isLocationAvailable?: boolean;
  isAccessRequested?: boolean;
  isAccessGranted?: boolean;
  init: (callback?: () => void) => void;
  getLocation: (callback: (location: TelegramLocation | null) => void) => void;
  openSettings: () => void;
};

function telegramWebApp():
  | {
      ready?: () => void;
      expand?: () => void;
      LocationManager?: TelegramLocationManager;
      initData?: string;
    }
  | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window as unknown as {
      Telegram?: { WebApp?: ReturnType<typeof telegramWebApp> };
    }
  ).Telegram?.WebApp;
}

export function isTelegramWebView() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const tg = telegramWebApp();
  return Boolean(tg?.initData) || /Telegram/i.test(ua);
}

export function isEmbeddedBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return (
    isTelegramWebView() ||
    /Instagram|FBAN|FBAV|OKApp|VKClient|Line\//i.test(ua)
  );
}

export function geoErrorMessage(code: number) {
  if (code === 1) {
    return "Joylashuv ruxsati kerak. «Ruxsat berish» tugmasini bosing.";
  }
  if (code === 2) {
    return "Joylashuvni aniqlab bo‘lmadi. Telefonning GPS xizmati yoqilganini tekshiring.";
  }
  if (code === 0) {
    return "Brauzeringiz geolokatsiyani qo‘llab-quvvatlamaydi.";
  }
  return "Joylashuvni aniqlash vaqti tugadi. Qayta urinib ko‘ring.";
}

export function geolocationSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "geolocation" in navigator &&
    Boolean(navigator.geolocation)
  );
}

function geoErrorCode(error: unknown): GeoErrorCode {
  if (error && typeof error === "object" && "code" in error) {
    const code = Number((error as { code: unknown }).code);
    if (code === 1 || code === 2 || code === 3) return code;
  }
  return 2;
}

function requestPosition(
  highAccuracy: boolean,
  timeout: number,
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: highAccuracy,
      timeout,
      maximumAge: 0,
    });
  });
}

function locationManager(): TelegramLocationManager | null {
  const lm = telegramWebApp()?.LocationManager;
  if (!lm || typeof lm.getLocation !== "function") return null;
  return lm;
}

async function initTelegramLocation(): Promise<TelegramLocationManager | null> {
  const tg = telegramWebApp();
  try {
    tg?.ready?.();
    tg?.expand?.();
  } catch {
    /* ignore */
  }
  const lm = locationManager();
  if (!lm) return null;
  if (lm.isInited) return lm;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => resolve(), 1200);
    try {
      lm.init(() => {
        window.clearTimeout(timer);
        resolve();
      });
    } catch {
      window.clearTimeout(timer);
      resolve();
    }
  });
  return lm;
}

function requestTelegramLocation(
  lm: TelegramLocationManager,
): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => resolve(null), 18000);
    try {
      lm.getLocation((data) => {
        window.clearTimeout(timer);
        if (data && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) {
          resolve({ lat: data.latitude, lng: data.longitude });
          return;
        }
        if (lm.isAccessRequested && !lm.isAccessGranted) {
          try {
            lm.openSettings();
          } catch {
            /* ignore */
          }
          reject(new GeoError(1, geoErrorMessage(1)));
          return;
        }
        resolve(null);
      });
    } catch {
      window.clearTimeout(timer);
      resolve(null);
    }
  });
}

export type SafeGeolocationOptions = {
  highAccuracyTimeout?: number;
  lowAccuracyTimeout?: number;
};

/**
 * Foydalanuvchi joylashuvini so‘raydi (Telegram Mini App LocationManager,
 * keyin brauzer geolocation). Ilova ichida ochilganini oldindan rad etmaydi —
 * ruxsat oynasi shu yerda chiqadi.
 */
export async function getCurrentPositionSafe(
  options?: SafeGeolocationOptions,
): Promise<{ lat: number; lng: number }> {
  const lm = await initTelegramLocation();
  if (lm && lm.isLocationAvailable !== false) {
    const fromTelegram = await requestTelegramLocation(lm);
    if (fromTelegram) return fromTelegram;
  }

  if (!geolocationSupported()) {
    throw new GeoError(0, geoErrorMessage(0));
  }

  const highTimeout = options?.highAccuracyTimeout ?? 12000;
  const lowTimeout = options?.lowAccuracyTimeout ?? 10000;

  try {
    const position = await requestPosition(true, highTimeout);
    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  } catch (firstError) {
    const firstCode = geoErrorCode(firstError);
    if (firstCode === 1) {
      if (lm?.isAccessRequested && !lm.isAccessGranted) {
        try {
          lm.openSettings();
        } catch {
          /* ignore */
        }
      }
      throw new GeoError(1, geoErrorMessage(1));
    }
    try {
      const position = await requestPosition(false, lowTimeout);
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    } catch (secondError) {
      const secondCode = geoErrorCode(secondError);
      throw new GeoError(secondCode, geoErrorMessage(secondCode));
    }
  }
}
